import { buildSeed } from './seed.js';
import { cloneSafe, randomId, isSafeId } from './security.js';
import { getSession, assertBranchAccess, canDeleteRecords, canManageClinic, canViewFinance } from './auth.js';
import { validateBillInputs, assertMoney, calcBill } from './money.js';
import { localIsoDate } from './dates.js';

const STORAGE_KEY = 'hm_demo_store_v2';

let state = null;
const listeners = new Set();

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export async function initStore({ reset = false } = {}) {
  if (!reset) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.version === 2 && Array.isArray(parsed.clinics)) {
          state = parsed;
          return state;
        }
      }
    } catch {
      /* seed below */
    }
  }
  state = await buildSeed();
  persist();
  return state;
}

export async function resetDemo() {
  return initStore({ reset: true });
}

function requireSession() {
  const session = getSession();
  if (!session) throw new Error('Chưa đăng nhập.');
  return session;
}

function clinicOf(session) {
  return state.clinics.find((c) => c.id === session.clinicId) || null;
}

function inScope(item, session, branchFilter) {
  if (!item) return false;
  if (session.role === 'superadmin') return true;
  if (item.clinicId !== session.clinicId) return false;
  const branch = branchFilter && branchFilter !== 'ALL' ? branchFilter : session.branch;
  if (session.role === 'admin' && (!branchFilter || branchFilter === 'ALL' || session.branch === 'ALL')) {
    if (!branchFilter || branchFilter === 'ALL') return true;
  }
  if (session.role !== 'admin' && session.role !== 'superadmin') {
    return item.branch === session.branch;
  }
  if (!branchFilter || branchFilter === 'ALL') return true;
  return item.branch === branchFilter;
}

export function scoped(collection, branchFilter) {
  const session = requireSession();
  const rows = state[collection] || [];
  return rows.filter((item) => inScope(item, session, branchFilter)).map((item) => cloneSafe(item));
}

export function getClinic() {
  const session = requireSession();
  if (session.role === 'superadmin') return null;
  return cloneSafe(clinicOf(session));
}

export function listClinicsForSaas() {
  const session = requireSession();
  if (session.role !== 'superadmin') throw new Error('Không đủ quyền.');
  return cloneSafe(state.clinics);
}

function bump(item) {
  item.version = (Number(item.version) || 0) + 1;
  item.updatedAt = Date.now();
  return item;
}

function findMutable(collection, id) {
  if (!isSafeId(id)) throw new Error('Mã bản ghi không hợp lệ.');
  const item = (state[collection] || []).find((x) => x.id === id);
  if (!item) throw new Error('Không tìm thấy bản ghi.');
  return item;
}

export function saveRecord(payload, { expectedVersion } = {}) {
  const session = requireSession();
  const clinic = clinicOf(session);
  if (!clinic) throw new Error('Phiên không gắn phòng khám.');

  const name = String(payload.name || '').trim();
  const phone = String(payload.phone || '').replace(/[\s.\-()]/g, '');
  if (!name) throw new Error('Vui lòng nhập họ tên khách hàng.');
  if (!/^\+?\d{9,12}$/.test(phone)) throw new Error('Số điện thoại chỉ gồm 9–12 chữ số.');

  const selectedBranch = payload.branch && payload.branch !== 'ALL' ? payload.branch : clinic.branches[0].name;
  const branch = session.role === 'admin' ? selectedBranch : session.branch;
  assertBranchAccess(session, branch);
  if (!(clinic.branches || []).some((b) => b.name === branch)) throw new Error('Chi nhánh không thuộc phòng khám.');

  const warranty = Boolean(payload.warranty);
  const currentForMerge = payload.id ? (state.medicalRecords || []).find((x) => x.id === payload.id) : null;
  const mergedServices = payload.followUp && currentForMerge
    ? [...(currentForMerge.services || []), ...(payload.services || [])]
    : payload.services;
  const bill = validateBillInputs({
    services: mergedServices,
    discount: payload.discount || 0,
    paidAmount: payload.paidAmount || 0,
    warranty
  });

  if (payload.nextAppt && payload.apptStatus !== 'completed') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.nextAppt)) throw new Error('Ngày hẹn không hợp lệ.');
  }

  if (payload.id) {
    const current = findMutable('medicalRecords', payload.id);
    if (!inScope(current, session, session.branch)) throw new Error('Không được sửa hồ sơ ngoài phạm vi.');
    if (expectedVersion != null && Number(current.version) !== Number(expectedVersion)) {
      throw new Error('Hồ sơ đã được người khác cập nhật. Tải lại rồi lưu.');
    }
    if (session.role === 'staff' && !payload.followUp) {
      throw new Error('Nhân viên chỉ được khám tiếp, không sửa hồ sơ gốc.');
    }
    Object.assign(current, {
      name, phone,
      yob: String(payload.yob || '').slice(0, 4),
      address: String(payload.address || '').slice(0, 200),
      doctorName: String(payload.doctorName || '').slice(0, 80),
      services: mergedServices,
      discount: bill.discount,
      paidAmount: bill.paidAmount,
      remainingDebt: bill.remainingDebt,
      notes: String(payload.notes || '').slice(0, 1000),
      nextAppt: payload.nextAppt || '',
      apptTime: payload.apptTime || '',
      apptStatus: payload.apptStatus || '',
      emr: payload.emr || current.emr,
      status: payload.nextAppt ? 'Đang điều trị' : 'Hoàn thành'
    });
    if (payload.paidDelta) {
      const delta = assertMoney(payload.paidDelta, { allowNegative: true, label: 'Điều chỉnh thu' });
      current.paymentHistory = [...(current.paymentHistory || []), { date: nowStamp(), amount: delta, method: payload.method || 'Tiền mặt', note: payload.followUp ? 'Khám tiếp' : 'Điều chỉnh' }];
      if (delta > 0) {
        state.receipts.push({
          id: randomId('rc'),
          clinicId: current.clinicId,
          branch: current.branch,
          recordId: current.id,
          patientName: current.name,
          amount: delta,
          method: payload.method || 'Tiền mặt',
          date: nowStamp(),
          note: payload.followUp ? 'Phiếu thu khám tiếp' : 'Phiếu thu điều chỉnh'
        });
      }
    }
    bump(current);
    persist();
    return cloneSafe(current);
  }

  const id = randomId('mr');
  const patientId = payload.patientId || nextPatientId(branch);
  const record = {
    id,
    clinicId: session.clinicId,
    branch,
    patientId,
    name, phone,
    yob: String(payload.yob || '').slice(0, 4),
    address: String(payload.address || '').slice(0, 200),
    doctorName: String(payload.doctorName || '').slice(0, 80),
    involvedStaff: payload.involvedStaff || [],
    services: payload.services,
    discount: bill.discount,
    paidAmount: bill.paidAmount,
    remainingDebt: bill.remainingDebt,
    paymentHistory: bill.paidAmount ? [{ date: nowStamp(), amount: bill.paidAmount, method: payload.method || 'Tiền mặt' }] : [],
    notes: String(payload.notes || '').slice(0, 1000),
    nextAppt: payload.nextAppt || '',
    apptTime: payload.apptTime || '',
    apptStatus: payload.apptStatus || '',
    status: payload.nextAppt ? 'Đang điều trị' : 'Hoàn thành',
    timestamp: nowStamp(),
    emr: payload.emr || { chiefComplaint: payload.notes || '', diagnosis: '', chart: {}, plan: '' },
    version: 1
  };
  state.medicalRecords.push(record);
  if (bill.paidAmount > 0) {
    state.receipts.push({
      id: randomId('rc'),
      clinicId: session.clinicId,
      branch,
      recordId: id,
      patientName: name,
      amount: bill.paidAmount,
      method: payload.method || 'Tiền mặt',
      date: nowStamp(),
      note: 'Phiếu thu khi tạo hồ sơ'
    });
  }
  persist();
  return cloneSafe(record);
}

export function updateEmrChart(recordId, chart, expectedVersion) {
  const session = requireSession();
  const rec = findMutable('medicalRecords', recordId);
  if (!inScope(rec, session, session.branch)) throw new Error('Không được sửa sơ đồ răng ngoài phạm vi.');
  if (expectedVersion != null && Number(rec.version) !== Number(expectedVersion)) {
    throw new Error('Hồ sơ đã được người khác cập nhật. Tải lại rồi lưu.');
  }
  const clean = {};
  Object.entries(chart || {}).forEach(([tooth, label]) => {
    if (!/^\d{2}$/.test(tooth) && !['toàn hàm', 'hàm trên', 'hàm dưới'].includes(tooth)) return;
    clean[tooth] = String(label || '').slice(0, 40);
  });
  rec.emr = { ...(rec.emr || {}), chart: clean };
  bump(rec);
  persist();
  return cloneSafe(rec);
}

export function collectPayment({ recordId, amount, method, expectedVersion }) {
  const session = requireSession();
  if (!session) throw new Error('Chưa đăng nhập.');
  const rec = findMutable('medicalRecords', recordId);
  if (!inScope(rec, session, session.branch)) throw new Error('Không được thu tiền hồ sơ ngoài phạm vi.');
  if (expectedVersion != null && Number(rec.version) !== Number(expectedVersion)) {
    throw new Error('Hồ sơ đã thay đổi. Tải lại rồi thu tiền.');
  }
  const pay = assertMoney(amount, { allowZero: false, label: 'Số tiền thu' });
  const bill = calcBill(rec);
  if (pay > bill.remainingDebt) throw new Error('Số tiền thu vượt công nợ còn lại.');
  rec.paidAmount = bill.paidAmount + pay;
  rec.remainingDebt = bill.grandTotal - rec.paidAmount;
  rec.paymentHistory = [...(rec.paymentHistory || []), { date: nowStamp(), amount: pay, method: method || 'Tiền mặt' }];
  bump(rec);
  state.receipts.push({
    id: randomId('rc'),
    clinicId: rec.clinicId,
    branch: rec.branch,
    recordId: rec.id,
    patientName: rec.name,
    amount: pay,
    method: method || 'Tiền mặt',
    date: nowStamp(),
    note: 'Phiếu thu công nợ'
  });
  persist();
  return cloneSafe(rec);
}

export function deleteRecord(id) {
  const session = requireSession();
  if (!canDeleteRecords(session)) throw new Error('Chỉ quản trị viên mới được xóa hồ sơ.');
  const rec = findMutable('medicalRecords', id);
  if (!inScope(rec, session, 'ALL')) throw new Error('Không được xóa hồ sơ ngoài phòng khám.');
  if (Number(rec.paidAmount) > 0 && session.role !== 'superadmin') {
    throw new Error('Hồ sơ đã phát sinh thu tiền, không xóa được.');
  }
  state.medicalRecords = state.medicalRecords.filter((x) => x.id !== id);
  persist();
}

export function setApptStatus(id, status) {
  const session = requireSession();
  const allowed = ['', 'confirmed', 'arrived', 'noshow'];
  if (!allowed.includes(status)) throw new Error('Trạng thái hẹn không hợp lệ.');
  const rec = findMutable('medicalRecords', id);
  if (!inScope(rec, session, session.branch)) throw new Error('Ngoài phạm vi chi nhánh.');
  const current = rec.apptStatus || '';
  const transitions = {
    '': ['confirmed', 'arrived', 'noshow'],
    confirmed: ['arrived', 'noshow', ''],
    arrived: [],
    noshow: ['confirmed']
  };
  if (status !== current && !(transitions[current] || []).includes(status)) {
    throw new Error('Không thể chuyển trạng thái hẹn này.');
  }
  rec.apptStatus = status;
  bump(rec);
  persist();
  return cloneSafe(rec);
}

export function saveExpense(payload) {
  const session = requireSession();
  if (!canViewFinance(session)) throw new Error('Không có quyền sổ quỹ.');
  const amount = assertMoney(payload.amount, { allowZero: false, label: 'Số tiền khoản chi' });
  const fallbackBranch = session.branch === 'ALL' ? clinicOf(session).branches[0].name : session.branch;
  const branch = session.role === 'admin' ? (payload.branch || fallbackBranch) : session.branch;
  assertBranchAccess(session, branch);
  const row = {
    id: payload.id || randomId('ex'),
    clinicId: session.clinicId,
    branch: branch === 'ALL' ? clinicOf(session).branches[0].name : branch,
    date: payload.date || localIsoDate(),
    category: String(payload.category || 'Khác').slice(0, 80),
    note: String(payload.note || '').slice(0, 300),
    amount,
    type: payload.type === 'income' ? 'income' : 'expense',
    version: 1
  };
  if (payload.id) {
    const cur = findMutable('expenses', payload.id);
    if (!inScope(cur, session, session.branch)) throw new Error('Ngoài phạm vi.');
    Object.assign(cur, row, { id: cur.id, version: cur.version });
    bump(cur);
  } else {
    state.expenses.push(row);
  }
  persist();
  return row;
}

export function adjustInventory({ id, delta, name, unit, minQty, expireAt, branch }) {
  const session = requireSession();
  if (id) {
    const item = findMutable('inventory', id);
    if (!inScope(item, session, session.branch)) throw new Error('Ngoài phạm vi kho.');
    const change = Number(delta);
    if (!Number.isInteger(change)) throw new Error('Số lượng điều chỉnh phải là số nguyên.');
    const next = item.qty + change;
    if (next < 0) throw new Error('Không được xuất quá tồn kho.');
    item.qty = next;
    bump(item);
    persist();
    return cloneSafe(item);
  }
  const qty = Number(delta);
  if (!Number.isInteger(qty) || qty < 0) throw new Error('Số lượng nhập kho không hợp lệ.');
  const useBranch = session.role === 'admin' ? (branch || clinicOf(session).branches[0].name) : session.branch;
  assertBranchAccess(session, useBranch);
  const item = {
    id: randomId('inv'),
    clinicId: session.clinicId,
    branch: useBranch,
    name: String(name || '').trim().slice(0, 80),
    unit: String(unit || 'cái').slice(0, 20),
    qty,
    minQty: Number(minQty) || 0,
    expireAt: expireAt || '',
    version: 1
  };
  if (!item.name) throw new Error('Nhập tên vật tư.');
  state.inventory.push(item);
  persist();
  return item;
}

export function lookupLaboPrice(workshop, itemName) {
  const session = requireSession();
  const key = (s) => String(s || '').trim().toLowerCase();
  return (state.laboPrices || []).find((p) => p.clinicId === session.clinicId && key(p.workshop) === key(workshop) && key(p.name) === key(itemName)) || null;
}

export function saveLaboOrder(payload) {
  const session = requireSession();
  const qty = Number(payload.qty);
  if (!Number.isInteger(qty) || qty < 1) throw new Error('Số lượng labo phải từ 1.');
  const priceRow = lookupLaboPrice(payload.workshop, payload.item);
  const unitPrice = priceRow ? priceRow.price : assertMoney(payload.unitPrice || 0, { label: 'Đơn giá labo' });
  if (!canManageClinic(session) && !priceRow) throw new Error('Chưa có giá xưởng. Liên hệ quản trị.');
  const amount = unitPrice * qty;
  assertMoney(amount, { label: 'Tiền phiếu labo' });
  const branch = session.role === 'admin' ? (payload.branch || clinicOf(session).branches[0].name) : session.branch;
  assertBranchAccess(session, branch);
  const order = {
    id: payload.id || randomId('lb'),
    clinicId: session.clinicId,
    branch,
    patientId: String(payload.patientId || '').slice(0, 40),
    patientName: String(payload.patientName || '').slice(0, 80),
    workshop: String(payload.workshop || '').slice(0, 80),
    tooth: String(payload.tooth || '').slice(0, 40),
    item: String(payload.item || '').slice(0, 80),
    shade: String(payload.shade || '').slice(0, 20),
    qty,
    unitPrice,
    amount,
    sentAt: payload.sentAt || localIsoDate(),
    dueAt: payload.dueAt || '',
    status: payload.status || 'Đang làm',
    paidWorkshop: Boolean(payload.paidWorkshop),
    version: 1
  };
  if (!order.patientName || !order.workshop || !order.item) throw new Error('Thiếu khách, xưởng hoặc loại phục hình.');
  if (payload.id) {
    const cur = findMutable('labo', payload.id);
    if (!inScope(cur, session, session.branch)) throw new Error('Ngoài phạm vi.');
    const allowed = ['Đang làm', 'Đã giao', 'Đã lắp', 'Hủy'];
    if (!allowed.includes(order.status)) throw new Error('Trạng thái labo không hợp lệ.');
    Object.assign(cur, order, { id: cur.id });
    bump(cur);
  } else {
    state.labo.push(order);
  }
  persist();
  return order;
}

export function saveLaboPrice(payload) {
  const session = requireSession();
  if (!canManageClinic(session)) throw new Error('Chỉ quản trị mới sửa bảng giá xưởng.');
  const price = assertMoney(payload.price, { allowZero: false, label: 'Giá xưởng' });
  const row = {
    id: payload.id || randomId('lp'),
    clinicId: session.clinicId,
    workshop: String(payload.workshop || '').trim().slice(0, 80),
    name: String(payload.name || '').trim().slice(0, 80),
    unit: String(payload.unit || 'răng').slice(0, 20),
    price
  };
  if (!row.workshop || !row.name) throw new Error('Nhập xưởng và hạng mục.');
  const dup = state.laboPrices.find((p) => p.clinicId === session.clinicId && p.id !== row.id && p.workshop === row.workshop && p.name === row.name);
  if (dup) throw new Error('Hạng mục đã có trong bảng giá.');
  if (payload.id) {
    const cur = findMutable('laboPrices', payload.id);
    Object.assign(cur, row, { id: cur.id });
  } else state.laboPrices.push(row);
  persist();
  return row;
}

export function punchAttendance({ staffId, kind }) {
  const session = requireSession();
  const staff = findMutable('staff', staffId);
  if (staff.clinicId !== session.clinicId) throw new Error('Nhân sự ngoài phòng khám.');
  if (session.role !== 'admin' && staff.branch !== session.branch) throw new Error('Ngoài chi nhánh.');
  const today = localIsoDate();
  let row = state.attendance.find((a) => a.staffId === staffId && a.date === today);
  const hhmm = new Date().toTimeString().slice(0, 5);
  if (!row) {
    row = { id: randomId('at'), clinicId: session.clinicId, staffId, date: today, checkIn: '', checkOut: '', hours: 0 };
    state.attendance.push(row);
  }
  if (kind === 'in') {
    if (row.checkIn) throw new Error('Đã chấm vào hôm nay.');
    row.checkIn = hhmm;
  } else if (kind === 'out') {
    if (!row.checkIn) throw new Error('Chưa chấm vào.');
    if (row.checkOut) throw new Error('Đã chấm ra hôm nay.');
    row.checkOut = hhmm;
    row.hours = hoursBetween(row.checkIn, row.checkOut);
  } else {
    throw new Error('Loại chấm công không hợp lệ.');
  }
  persist();
  return cloneSafe(row);
}

export function deductStockForService(inventoryId, qty) {
  return adjustInventory({ id: inventoryId, delta: -Math.abs(Number(qty) || 0) });
}

function nextPatientId(branch) {
  const prefix = branch === 'Thủ Đức' ? 'HM-TD' : 'HM-Q1';
  const n = state.medicalRecords.filter((r) => r.patientId?.startsWith(prefix)).length + 1;
  return `${prefix}-${String(n).padStart(3, '0')}`;
}

function nowStamp() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

function hoursBetween(a, b) {
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  return Math.max(0, Math.round(((bh * 60 + bm) - (ah * 60 + am)) / 6) / 10);
}

export function exportBackup() {
  const session = requireSession();
  if (!canManageClinic(session)) throw new Error('Chỉ quản trị mới sao lưu.');
  const clinicId = session.clinicId;
  return {
    exportedAt: new Date().toISOString(),
    clinicId,
    medicalRecords: state.medicalRecords.filter((x) => x.clinicId === clinicId),
    expenses: state.expenses.filter((x) => x.clinicId === clinicId),
    inventory: state.inventory.filter((x) => x.clinicId === clinicId),
    labo: state.labo.filter((x) => x.clinicId === clinicId),
    staff: state.staff.filter((x) => x.clinicId === clinicId)
  };
}
