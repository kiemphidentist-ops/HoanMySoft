import { html, setHtml, raw, escapeHtml } from './security.js';
import { formatMoney, parseMoney } from './money.js';
import { initStore, resetDemo, scoped, getClinic, saveRecord, collectPayment, deleteRecord, setApptStatus, saveExpense, adjustInventory, saveLaboOrder, saveLaboPrice, lookupLaboPrice, punchAttendance, getState, subscribe, updateEmrChart } from './store.js';
import { loginClinic, loginSaas, getSession, clearSession, canViewFinance, canManageClinic, visibleBranches } from './auth.js';
import { getDataMode } from './firebase-adapter.js';
import { APP_META } from './config.js';
import { localIsoDate, addLocalDays } from './dates.js';

const FDI_UPPER = ['18', '17', '16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26', '27', '28'];
const FDI_LOWER = ['48', '47', '46', '45', '44', '43', '42', '41', '31', '32', '33', '34', '35', '36', '37', '38'];
const NAV = [
  { id: 'overview', label: 'Tổng quan', ico: '⌂' },
  { id: 'medical', label: 'Hồ sơ', ico: '☺' },
  { id: 'appointments', label: 'Lịch hẹn', ico: '◷' },
  { id: 'finance', label: 'Thu chi', ico: '▣' },
  { id: 'more', label: 'Thêm', ico: '☰' }
];
const MORE = [
  { id: 'expenses', label: 'Sổ quỹ' },
  { id: 'inventory', label: 'Kho vật tư' },
  { id: 'labo', label: 'Xưởng labo' },
  { id: 'hr', label: 'Chấm công' },
  { id: 'reminders', label: 'Nhắc hẹn' }
];

const ui = {
  tab: 'overview',
  query: '',
  debtOnly: false,
  apptView: 'today',
  selectedId: null,
  selectedKind: 'record',
  branch: 'ALL',
  sheet: null,
  logoTaps: []
};

function $(sel, root = document) { return root.querySelector(sel); }
function toast(msg, type = 'ok') {
  const el = $('#toast');
  el.hidden = false;
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.textContent = msg;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2800);
}

function todayIso() { return localIsoDate(); }
function addDaysIso(n) { return addLocalDays(n); }

function records() {
  return scoped('medicalRecords', ui.branch);
}
function selectedRecord() {
  return records().find((r) => r.id === ui.selectedId) || null;
}

function reminderText(r) {
  const clinic = getClinic();
  return `${clinic?.name || 'Phòng khám'} xin chào ${r.name}. Nhắc lịch hẹn ${r.apptTime ? `lúc ${r.apptTime} ` : ''}ngày ${r.nextAppt}. Vui lòng phản hồi để xác nhận. Cảm ơn!`;
}

function openSheet(title, bodyHtml) {
  ui.sheet = { title, bodyHtml };
  renderSheet();
}
function closeSheet() {
  ui.sheet = null;
  renderSheet();
}
function renderSheet() {
  const root = $('#sheet-root');
  if (!ui.sheet) { root.replaceChildren(); return; }
  setHtml(root, html`
    <div class="sheet-backdrop" data-close-sheet="1"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${ui.sheet.title}">
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <h3>${ui.sheet.title}</h3>
        <button type="button" class="btn btn-ghost btn-sm" data-close-sheet="1">Đóng</button>
      </div>
      ${raw(ui.sheet.bodyHtml)}
    </div>
  `);
}

function loginView() {
  const mode = getDataMode();
  setHtml($('#app'), html`
    <section class="login-screen">
      <form class="login-card" id="login-form">
        <button type="button" class="logo-btn brand-mark" id="logo-secret" aria-label="Hoàn Mỹ CRM">
          <img src="/icons/icon.svg" alt="" />
        </button>
        <h1>Hoàn Mỹ CRM</h1>
        <p class="sub">Đăng nhập phòng khám bằng mã và PIN</p>
        <div class="field"><label for="login-code">Mã phòng khám</label>
          <input id="login-code" name="code" maxlength="40" autocomplete="username" placeholder="DEMO" /></div>
        <div class="field"><label for="login-pin">Mã PIN</label>
          <input id="login-pin" name="pin" type="password" inputmode="numeric" maxlength="20" autocomplete="current-password" /></div>
        <button class="btn btn-gold" type="submit">Đăng nhập</button>
        <p class="hint">${mode.reason}</p>
        <div class="demo-box">Bản xem trước chạy dữ liệu mẫu tiếng Việt, không kết nối máy chủ thật. Thông tin đăng nhập demo nằm trong README.</div>
      </form>
    </section>
  `);
}

function saasGate() {
  openSheet('Xác thực', html`
    <form id="saas-form" class="form-grid">
      <div class="field"><label for="sa-email">Email</label><input id="sa-email" type="email" autocomplete="username" /></div>
      <div class="field"><label for="sa-pass">Mật khẩu</label><input id="sa-pass" type="password" autocomplete="current-password" /></div>
      <button class="btn btn-ink" type="submit">Tiếp tục</button>
    </form>
  `);
}

function maybeOpenSaasFromHash() {
  if (location.hash === '#saas' && !getSession()) saasGate();
}

function onLogoTap() {
  const now = Date.now();
  ui.logoTaps = ui.logoTaps.filter((t) => now - t < 3000);
  ui.logoTaps.push(now);
  if (ui.logoTaps.length >= 5) {
    ui.logoTaps = [];
    saasGate();
  }
}

function shell() {
  const session = getSession();
  const clinic = session.role === 'superadmin' ? { name: 'Điều hành', branches: [] } : getClinic();
  const branches = session.role === 'superadmin' ? [] : visibleBranches(session, clinic);
  setHtml($('#app'), html`
    <div class="shell">
      <header class="topbar">
        <button type="button" class="logo-btn" id="logo-secret" aria-label="Hoàn Mỹ CRM"><img src="/icons/icon.svg" alt="" /></button>
        <div class="grow">
          <h1>${clinic?.name || APP_META.name}</h1>
          <div class="meta">${session.clinicCode} · ${session.role === 'admin' ? 'Quản trị' : session.displayName}</div>
        </div>
        ${session.role === 'admin' ? raw(html`
          <select class="chip" id="branch-switch" aria-label="Chi nhánh">
            ${branches.map((b) => raw(`<option value="${escapeHtml(b)}" ${ui.branch === b ? 'selected' : ''}>${escapeHtml(b === 'ALL' ? 'Tất cả cơ sở' : b)}</option>`))}
          </select>
        `) : raw(html`<span class="chip">${session.branch}</span>`)}
        <button class="chip" id="btn-logout" type="button">Thoát</button>
      </header>
      <div class="workspace">
        <nav class="rail" aria-label="Điều hướng chính">
          ${NAV.filter((n) => n.id !== 'more').map((n) => raw(html`<button type="button" data-tab="${n.id}" class="${ui.tab === n.id ? 'active' : ''}"><span>${n.ico}</span>${n.label}</button>`))}
          ${MORE.map((n) => raw(html`<button type="button" data-tab="${n.id}" class="${ui.tab === n.id ? 'active' : ''}"><span>•</span>${n.label}</button>`))}
        </nav>
        <main class="main" id="main-pane">${raw(renderMain())}</main>
        <aside class="detail" id="detail-pane">${raw(renderDetail())}</aside>
      </div>
      <nav class="bottom-nav" aria-label="Điều hướng điện thoại">
        ${NAV.map((n) => raw(html`<button type="button" data-tab="${n.id}" class="${(n.id === 'more' ? MORE.some((m) => m.id === ui.tab) : ui.tab === n.id) ? 'active' : ''}"><span class="ico">${n.ico}</span>${n.label}</button>`))}
      </nav>
    </div>
  `);
}

function renderMain() {
  if (getSession()?.role === 'superadmin') return renderSaas();
  switch (ui.tab) {
    case 'overview': return renderOverview();
    case 'medical': return renderMedical();
    case 'appointments': return renderAppointments();
    case 'finance': return renderFinance();
    case 'expenses': return renderExpenses();
    case 'inventory': return renderInventory();
    case 'labo': return renderLabo();
    case 'hr': return renderHr();
    case 'reminders': return renderReminders();
    case 'more': return renderMore();
    default: return renderOverview();
  }
}

function renderOverview() {
  const rows = records();
  const today = todayIso();
  const apptToday = rows.filter((r) => r.nextAppt === today);
  const debt = rows.reduce((s, r) => s + (Number(r.remainingDebt) || 0), 0);
  const paid = rows.reduce((s, r) => s + (Number(r.paidAmount) || 0), 0);
  const low = scoped('inventory', ui.branch).filter((i) => i.qty <= i.minQty).length;
  return html`
    <div class="section-title"><h2>Tổng quan hôm nay</h2></div>
    <div class="kpi-grid">
      <article class="card kpi"><div class="label">Hẹn hôm nay</div><div class="value">${apptToday.length}</div></article>
      <article class="card kpi"><div class="label">Hồ sơ</div><div class="value">${rows.length}</div></article>
      ${canViewFinance() ? raw(html`<article class="card kpi"><div class="label">Đã thu</div><div class="value">${formatMoney(paid)}</div></article>
      <article class="card kpi"><div class="label">Còn nợ</div><div class="value debt">${formatMoney(debt)}</div></article>`) : raw(html`<article class="card kpi"><div class="label">Kho sắp hết</div><div class="value">${low}</div></article>`)}
    </div>
    <div class="section-title"><h2>Lịch trong ngày</h2></div>
    <div class="list">${apptToday.length ? apptToday.map(apptCard) : raw('<div class="empty">Không có lịch hẹn hôm nay.</div>')}</div>
  `;
}

function filteredRecords() {
  const q = ui.query.trim().toLowerCase();
  return records().filter((r) => {
    if (ui.debtOnly && !(Number(r.remainingDebt) > 0)) return false;
    if (!q) return true;
    return [r.name, r.phone, r.patientId].some((x) => String(x || '').toLowerCase().includes(q));
  });
}

function renderMedical() {
  const rows = filteredRecords();
  return html`
    <div class="section-title"><h2>Hồ sơ & bệnh án</h2>
      <button class="btn btn-gold btn-sm" data-open="new-record" type="button">Tạo hồ sơ</button></div>
    <div class="toolbar">
      <input class="search" id="patient-search" placeholder="Tìm mã, tên hoặc SĐT" value="${ui.query}" />
      <button class="btn btn-ghost btn-sm" data-toggle-debt type="button">${ui.debtOnly ? 'Bỏ lọc nợ' : 'Lọc nợ'}</button>
    </div>
    <div class="list">${rows.map(recordCard) || raw('<div class="empty">Không có hồ sơ.</div>')}</div>
  `;
}

function recordCard(r) {
  return raw(html`
    <button class="row-card ${ui.selectedId === r.id ? 'active' : ''}" data-select="${r.id}" data-kind="record" type="button">
      <div class="name">${r.name}</div>
      <div class="sub">${r.patientId} · ${r.phone} · ${r.branch} · ${r.doctorName || 'Chưa gán BS'}</div>
      <div class="money-row"><span>${(r.services || []).map((s) => s.name).join(', ')}</span>
        ${canViewFinance() ? raw(html`<span class="${r.remainingDebt > 0 ? 'debt' : 'paid'}">${r.remainingDebt > 0 ? `Nợ ${formatMoney(r.remainingDebt)}` : 'Đủ'}</span>`) : ''}</div>
    </button>
  `);
}

function apptCard(r) {
  const st = { '': 'Chưa xác nhận', confirmed: 'Đã xác nhận', arrived: 'Đã đến', noshow: 'Không đến' }[r.apptStatus || ''];
  return raw(html`
    <button class="row-card ${ui.selectedId === r.id ? 'active' : ''}" data-select="${r.id}" data-kind="record" type="button">
      <div class="name">${r.apptTime || '--:--'} · ${r.name}</div>
      <div class="sub">${r.nextAppt} · ${r.doctorName || ''} · ${r.phone}</div>
      <span class="badge ${r.apptStatus === 'arrived' ? 'ok' : r.apptStatus === 'noshow' ? 'bad' : 'warn'}">${st}</span>
    </button>
  `);
}

function renderAppointments() {
  const rows = records().filter((r) => r.nextAppt && r.nextAppt !== 'Hoàn thành');
  const view = ui.apptView;
  const filtered = rows.filter((r) => {
    if (view === 'today') return r.nextAppt === todayIso();
    if (view === 'tomorrow') return r.nextAppt === addDaysIso(1);
    if (view === 'overdue') return r.nextAppt < todayIso() && r.apptStatus !== 'arrived';
    if (view === 'recall') return false;
    return r.nextAppt >= todayIso() && r.nextAppt <= addDaysIso(6);
  });
  return html`
    <div class="section-title"><h2>Lịch hẹn & tái khám</h2></div>
    <div class="pills">
      ${[['today', 'Hôm nay'], ['tomorrow', 'Ngày mai'], ['week', '7 ngày'], ['overdue', 'Quá hạn'], ['recall', 'Tái khám']].map(([id, label]) => raw(html`<button class="pill ${view === id ? 'active' : ''}" data-appt-view="${id}" type="button">${label}</button>`))}
    </div>
    <div class="list" style="margin-top:10px">${view === 'recall' ? raw(renderRecallList()) : (filtered.map(apptCard) || raw('<div class="empty">Không có lịch.</div>'))}</div>
  `;
}

function recallRows() {
  const cutoff = addDaysIso(-180);
  return records().filter((r) => {
    const last = (r.timestamp || '').split(' ')[0].split('/').reverse().join('-');
    return last && last <= cutoff && !r.nextAppt;
  });
}
function renderRecallList() {
  const rows = recallRows();
  return rows.length ? rows.map(recordCard).join('') : '<div class="empty">Không có khách cần gọi tái khám.</div>';
}

function renderFinance() {
  if (!canViewFinance()) return html`<div class="empty">Bạn không có quyền xem doanh thu.</div>`;
  const rows = records();
  const income = rows.reduce((s, r) => s + (Number(r.paidAmount) || 0), 0);
  const debt = rows.reduce((s, r) => s + (Number(r.remainingDebt) || 0), 0);
  const expense = scoped('expenses', ui.branch).filter((e) => e.type !== 'income').reduce((s, e) => s + e.amount, 0);
  const receipts = scoped('receipts', ui.branch);
  return html`
    <div class="section-title"><h2>Doanh thu · công nợ · phiếu thu</h2></div>
    <div class="kpi-grid">
      <article class="card kpi"><div class="label">Thực thu</div><div class="value">${formatMoney(income)}</div></article>
      <article class="card kpi"><div class="label">Khách nợ</div><div class="value debt">${formatMoney(debt)}</div></article>
      <article class="card kpi"><div class="label">Chi phí</div><div class="value">${formatMoney(expense)}</div></article>
      <article class="card kpi"><div class="label">Lợi nhuận</div><div class="value">${formatMoney(income - expense)}</div></article>
    </div>
    <div class="section-title"><h2>Phiếu thu gần đây</h2></div>
    <div class="list">${receipts.slice().reverse().map((rc) => raw(html`
      <article class="row-card"><div class="name">${rc.patientName}</div>
        <div class="sub">${rc.date} · ${rc.method} · ${rc.branch}</div>
        <div class="paid">${formatMoney(rc.amount)}</div></article>
    `))}</div>
  `;
}

function renderExpenses() {
  if (!canViewFinance()) return html`<div class="empty">Bạn không có quyền sổ quỹ.</div>`;
  const rows = scoped('expenses', ui.branch);
  return html`
    <div class="section-title"><h2>Sổ quỹ</h2>
      <button class="btn btn-gold btn-sm" data-open="expense" type="button">Tạo khoản</button></div>
    <div class="list">${rows.map((e) => raw(html`
      <button class="row-card" data-select="${e.id}" data-kind="expense" type="button">
        <div class="name">${e.category} · ${formatMoney(e.amount)}</div>
        <div class="sub">${e.date} · ${e.branch} · ${e.note}</div>
      </button>`))}</div>
  `;
}

function renderInventory() {
  const rows = scoped('inventory', ui.branch);
  return html`
    <div class="section-title"><h2>Kho vật tư</h2>
      <button class="btn btn-gold btn-sm" data-open="inventory" type="button">Nhập kho</button></div>
    <div class="list">${rows.map((i) => raw(html`
      <button class="row-card" data-select="${i.id}" data-kind="inventory" type="button">
        <div class="name">${i.name}</div>
        <div class="sub">${i.branch} · ${i.qty} ${i.unit} · hạn ${i.expireAt || '—'}</div>
        <span class="badge ${i.qty <= i.minQty || (i.expireAt && i.expireAt < todayIso()) ? 'bad' : 'ok'}">${i.qty <= i.minQty ? 'Sắp hết' : 'Đủ tồn'}</span>
      </button>`))}</div>
  `;
}

function renderLabo() {
  const rows = scoped('labo', ui.branch);
  const debt = rows.filter((o) => !o.paidWorkshop).reduce((s, o) => s + o.amount, 0);
  return html`
    <div class="section-title"><h2>Labo tự tính tiền</h2>
      <button class="btn btn-gold btn-sm" data-open="labo" type="button">Phiếu mới</button></div>
    ${canManageClinic() ? raw(html`<button class="btn btn-ghost btn-sm" data-open="labo-price" type="button">Bảng giá xưởng</button>`) : ''}
    <p class="muted">Còn nợ xưởng: <b class="debt">${formatMoney(debt)}</b></p>
    <div class="list">${rows.map((o) => raw(html`
      <button class="row-card" data-select="${o.id}" data-kind="labo" type="button">
        <div class="name">${o.patientName} · ${o.item}</div>
        <div class="sub">${o.workshop} · răng ${o.tooth} · SL ${o.qty} · ${o.status}</div>
        <div class="money-row"><span>${formatMoney(o.unitPrice)} × ${o.qty}</span><b>${formatMoney(o.amount)}</b></div>
      </button>`))}</div>
  `;
}

function renderHr() {
  const staff = scoped('staff', ui.branch);
  const today = todayIso();
  const att = getState().attendance.filter((a) => a.date === today);
  return html`
    <div class="section-title"><h2>Nhân sự & chấm công</h2></div>
    <div class="list">${staff.map((s) => {
      const a = att.find((x) => x.staffId === s.id);
      return raw(html`<article class="row-card">
        <div class="name">${s.name}</div>
        <div class="sub">${s.role} · ${s.branch}</div>
        <div class="sub">Vào ${a?.checkIn || '—'} · Ra ${a?.checkOut || '—'}</div>
        <div class="actions">
          <button class="btn btn-ghost btn-sm" data-punch="${s.id}" data-kind="in" type="button">Chấm vào</button>
          <button class="btn btn-ink btn-sm" data-punch="${s.id}" data-kind="out" type="button">Chấm ra</button>
        </div>
      </article>`);
    })}</div>
  `;
}

function renderReminders() {
  const rows = records().filter((r) => r.nextAppt === todayIso() || r.nextAppt === addDaysIso(1));
  return html`
    <div class="section-title"><h2>Nhắc hẹn Zalo / SMS</h2></div>
    <div class="list">${rows.map((r) => raw(html`
      <article class="row-card">
        <div class="name">${r.name}</div>
        <div class="sub">${r.nextAppt} ${r.apptTime || ''} · ${r.phone}</div>
        <div class="actions">
          <a class="btn btn-ghost btn-sm" href="https://zalo.me/${encodeURIComponent(r.phone)}" target="_blank" rel="noopener">Zalo</a>
          <a class="btn btn-ghost btn-sm" href="sms:${encodeURIComponent(r.phone)}?body=${encodeURIComponent(reminderText(r))}">SMS</a>
          <button class="btn btn-ink btn-sm" data-copy="${r.id}" type="button">Chép tin</button>
        </div>
      </article>`))}</div>
  `;
}

function renderMore() {
  return html`
    <div class="section-title"><h2>Phân hệ vận hành</h2></div>
    <div class="more-grid">${MORE.map((m) => raw(html`<button class="btn btn-ghost" data-tab="${m.id}" type="button">${m.label}</button>`))}</div>
    <div class="card" style="margin-top:12px">
      <p class="muted">Đặt lại dữ liệu mẫu trên máy này.</p>
      <button class="btn btn-danger" id="btn-reset" type="button">Khôi phục demo</button>
    </div>
  `;
}

function renderSaas() {
  const clinics = getState().clinics;
  return html`
    <div class="section-title"><h2>Khách hàng phần mềm</h2></div>
    <div class="list">${clinics.map((c) => raw(html`
      <article class="row-card"><div class="name">${c.name}</div>
        <div class="sub">${c.code} · hết hạn ${c.expireAt} · ${c.branches.length} chi nhánh</div></article>
    `))}</div>
  `;
}

function dentalChart(chart = {}) {
  const toothBtn = (n) => raw(html`<button type="button" class="tooth ${chart[n] ? 'on' : ''}" data-tooth="${n}" title="${chart[n] || ''}">${n}${chart[n] ? raw('<small></small>') : ''}</button>`);
  return html`<div class="chart"><div class="arch">${FDI_UPPER.map(toothBtn)}</div><div class="arch">${FDI_LOWER.map(toothBtn)}</div></div>`;
}

function renderDetail() {
  if (window.matchMedia('(max-width: 959px)').matches) return '';
  if (ui.selectedKind === 'record') {
    const r = selectedRecord();
    if (!r) return html`<div class="empty">Chọn một hồ sơ hoặc lịch hẹn để xem và thao tác trên cùng màn hình.</div>`;
    return recordDetail(r);
  }
  if (ui.selectedKind === 'inventory') {
    const i = scoped('inventory', ui.branch).find((x) => x.id === ui.selectedId);
    if (!i) return html`<div class="empty">Chọn vật tư.</div>`;
    return inventoryDetail(i);
  }
  if (ui.selectedKind === 'labo') {
    const o = scoped('labo', ui.branch).find((x) => x.id === ui.selectedId);
    if (!o) return html`<div class="empty">Chọn phiếu labo.</div>`;
    return html`<div class="detail-panel"><h2>${o.patientName}</h2>
      <p>${o.item} · ${o.workshop}</p>
      <p>Tự tính: ${formatMoney(o.unitPrice)} × ${o.qty} = <b>${formatMoney(o.amount)}</b></p>
      <p>Hẹn lắp ${o.dueAt} · ${o.status}</p></div>`;
  }
  return html`<div class="empty">Chọn một dòng để xem chi tiết.</div>`;
}

function inventoryDetail(i) {
  return html`<div class="detail-panel"><h2 class="desktop-only">${i.name}</h2><p>${i.qty} ${i.unit} · ${i.branch}</p>
    <div class="actions">
      <button class="btn btn-ghost" data-stock="${i.id}" data-delta="-1" type="button">Xuất 1</button>
      <button class="btn btn-gold" data-stock="${i.id}" data-delta="1" type="button">Nhập 1</button>
    </div></div>`;
}

function recordDetail(r) {
  return html`
    <div class="detail-panel">
      <h2 class="desktop-only">${r.name}</h2>
      <p class="muted wrap">${r.patientId} · ${r.phone} · NS ${r.yob || '—'} · ${r.branch}</p>
      <p>${r.address || ''}</p>
      <div class="card"><b>Bệnh án điện tử</b>
        <p>Lý do khám: ${r.emr?.chiefComplaint || r.notes || '—'}</p>
        <p>Chẩn đoán: ${r.emr?.diagnosis || '—'}</p>
        <p>Kế hoạch: ${r.emr?.plan || '—'}</p>
      </div>
      ${raw(dentalChart(r.emr?.chart || {}))}
      <div class="card"><b>Dịch vụ</b>
        ${(r.services || []).map((s) => raw(html`<div class="money-row"><span>${s.name} · R${s.tooth || '—'}</span><span>${canViewFinance() ? formatMoney(s.unitPrice * s.quantity) : `SL ${s.quantity}`}</span></div>`))}
      </div>
      ${canViewFinance() ? raw(html`<div class="money-row"><span>Đã thu</span><b class="paid">${formatMoney(r.paidAmount)}</b></div>
        <div class="money-row"><span>Còn nợ</span><b class="debt">${formatMoney(r.remainingDebt)}</b></div>`) : ''}
      <div class="actions">
        <button class="btn btn-gold btn-sm" data-open="follow" type="button">Khám tiếp</button>
        <button class="btn btn-ink btn-sm" data-open="pay" type="button">Thu tiền</button>
        <button class="btn btn-ghost btn-sm" data-open="edit" type="button">Sửa hồ sơ</button>
        ${r.nextAppt ? raw(html`<button class="btn btn-ghost btn-sm" data-appt="confirmed" type="button">Xác nhận hẹn</button>
          <button class="btn btn-ghost btn-sm" data-appt="arrived" type="button">Đã đến</button>`) : ''}
        ${canManageClinic() ? raw(html`<button class="btn btn-danger btn-sm" data-del="${r.id}" type="button">Xóa</button>`) : ''}
      </div>
    </div>
  `;
}

function recordForm(existing, follow = false) {
  const r = existing || { services: [{ name: 'Khám tổng quát', tooth: '', quantity: 1, unitPrice: 200000 }], discount: 0, paidAmount: 0 };
  const s = (r.services && r.services[0]) || { name: '', tooth: '', quantity: 1, unitPrice: 0 };
  return html`
    <form id="record-form" class="form-grid" data-id="${existing?.id || ''}" data-follow="${follow ? '1' : ''}" data-version="${existing?.version || ''}">
      <div class="field"><label>Họ tên</label><input name="name" required value="${existing?.name || ''}" ${follow ? 'readonly' : ''} /></div>
      <div class="two">
        <div class="field"><label>SĐT</label><input name="phone" required value="${existing?.phone || ''}" ${follow ? 'readonly' : ''} /></div>
        <div class="field"><label>Năm sinh</label><input name="yob" value="${existing?.yob || ''}" /></div>
      </div>
      <div class="field"><label>Địa chỉ</label><input name="address" value="${existing?.address || ''}" /></div>
      <div class="field"><label>Bác sĩ</label><input name="doctorName" value="${existing?.doctorName || ''}" /></div>
      ${!follow && existing?.services?.length > 1 ? raw(html`<div class="card"><b>Dịch vụ hiện có</b>${existing.services.map((item) => raw(html`<div class="money-row"><span>${item.name} · R${item.tooth || '—'}</span><span>SL ${item.quantity}</span></div>`))}<p class="muted">Sửa dòng đầu tiên bên dưới. Các dịch vụ còn lại được giữ nguyên.</p></div>`) : ''}
      <div class="field"><label>Dịch vụ</label><input name="svcName" value="${follow ? '' : s.name}" placeholder="Tên dịch vụ" /></div>
      <div class="two">
        <div class="field"><label>Răng (FDI)</label><input name="tooth" value="${follow ? '' : (s.tooth || '')}" /></div>
        <div class="field"><label>SL</label><input name="qty" type="number" min="1" value="${follow ? 1 : s.quantity}" /></div>
      </div>
      <div class="two">
        <div class="field"><label>Đơn giá</label><input name="price" value="${follow ? 0 : s.unitPrice}" /></div>
        <div class="field"><label>Giảm giá</label><input name="discount" value="${follow ? 0 : (r.discount || 0)}" /></div>
      </div>
      <div class="two">
        <div class="field"><label>Đã thu</label><input name="paid" value="${follow ? 0 : (r.paidAmount || 0)}" /></div>
        <div class="field"><label>Hình thức</label><select name="method"><option>Tiền mặt</option><option>Chuyển khoản</option></select></div>
      </div>
      <div class="two">
        <div class="field"><label>Ngày hẹn</label><input name="nextAppt" type="date" value="${existing?.nextAppt || ''}" /></div>
        <div class="field"><label>Giờ hẹn</label><input name="apptTime" type="time" value="${existing?.apptTime || ''}" /></div>
      </div>
      <div class="field"><label>Ghi chú / lý do khám</label><textarea name="notes" rows="2">${existing?.notes || ''}</textarea></div>
      <button class="btn btn-gold" type="submit">Lưu</button>
    </form>
  `;
}

function render() {
  if (!getSession()) loginView();
  else shell();
  renderSheet();
}

function refreshPanes() {
  if (!getSession()) return render();
  const main = $('#main-pane');
  const detail = $('#detail-pane');
  if (main) setHtml(main, renderMain());
  if (detail) setHtml(detail, renderDetail());
}

async function boot() {
  await initStore();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  subscribe(() => refreshPanes());
  render();
  maybeOpenSaasFromHash();
  window.addEventListener('hashchange', maybeOpenSaasFromHash);
}

document.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button, a, [data-close-sheet]');
  if (!t) return;
  try {
    if (t.id === 'logo-secret') { onLogoTap(); return; }
    if (t.dataset.closeSheet) { closeSheet(); return; }
    if (t.id === 'btn-logout') { clearSession(); ui.selectedId = null; render(); return; }
    if (t.id === 'btn-reset') { await resetDemo(); toast('Đã khôi phục dữ liệu mẫu'); refreshPanes(); return; }
    if (t.dataset.tab) {
      ui.tab = t.dataset.tab;
      if (ui.tab !== 'medical' && ui.tab !== 'appointments' && ui.tab !== 'overview') ui.selectedKind = ui.tab === 'inventory' || ui.tab === 'labo' || ui.tab === 'expenses' ? ui.tab : ui.selectedKind;
      render();
      return;
    }
    if (t.dataset.select) {
      ui.selectedId = t.dataset.select;
      ui.selectedKind = t.dataset.kind || 'record';
      refreshPanes();
      if (window.matchMedia('(max-width: 959px)').matches && ui.selectedKind === 'record') {
        const r = selectedRecord();
        if (r) openSheet(r.name, recordDetail(r));
      }
      if (window.matchMedia('(max-width: 959px)').matches && ui.selectedKind === 'inventory') {
        const item = scoped('inventory', ui.branch).find((x) => x.id === ui.selectedId);
        if (item) openSheet(item.name, inventoryDetail(item));
      }
      return;
    }
    if (t.dataset.toggleDebt != null) { ui.debtOnly = !ui.debtOnly; refreshPanes(); return; }
    if (t.dataset.apptView) { ui.apptView = t.dataset.apptView; refreshPanes(); return; }
    if (t.dataset.open === 'new-record') { openSheet('Tạo hồ sơ mới', recordForm(null)); return; }
    if (t.dataset.open === 'edit') { const r = selectedRecord(); if (r) openSheet('Sửa hồ sơ', recordForm(r)); return; }
    if (t.dataset.open === 'follow') { const r = selectedRecord(); if (r) openSheet('Khám tiếp', recordForm(r, true)); return; }
    if (t.dataset.open === 'pay') {
      const r = selectedRecord();
      if (!r) return;
      openSheet('Thu tiền / phiếu thu', html`
        <form id="pay-form" class="form-grid" data-id="${r.id}" data-version="${r.version}">
          <p>Còn nợ ${formatMoney(r.remainingDebt)}</p>
          <div class="field"><label>Số tiền</label><input name="amount" inputmode="numeric" /></div>
          <div class="field"><label>Hình thức</label><select name="method"><option>Tiền mặt</option><option>Chuyển khoản</option></select></div>
          <button class="btn btn-gold" type="submit">Lập phiếu thu</button>
        </form>`);
      return;
    }
    if (t.dataset.open === 'expense') {
      openSheet('Sổ quỹ', html`<form id="expense-form" class="form-grid">
        <div class="field"><label>Hạng mục</label><input name="category" required /></div>
        <div class="field"><label>Số tiền</label><input name="amount" required /></div>
        <div class="field"><label>Nội dung</label><input name="note" /></div>
        <div class="field"><label>Loại</label><select name="type"><option value="expense">Chi</option><option value="income">Thu khác</option></select></div>
        <button class="btn btn-gold" type="submit">Lưu</button></form>`);
      return;
    }
    if (t.dataset.open === 'inventory') {
      openSheet('Nhập kho', html`<form id="inv-form" class="form-grid">
        <div class="field"><label>Tên vật tư</label><input name="name" required /></div>
        <div class="two"><div class="field"><label>SL</label><input name="qty" type="number" min="0" value="1" /></div>
        <div class="field"><label>Đơn vị</label><input name="unit" value="hộp" /></div></div>
        <button class="btn btn-gold" type="submit">Lưu</button></form>`);
      return;
    }
    if (t.dataset.open === 'labo') {
      openSheet('Phiếu labo', html`<form id="labo-form" class="form-grid">
        <div class="field"><label>Khách</label><input name="patientName" required /></div>
        <div class="field"><label>Xưởng</label><input name="workshop" value="Xưởng Sứ Việt" /></div>
        <div class="field"><label>Hạng mục</label><input name="item" value="Răng sứ zirconia" /></div>
        <div class="two"><div class="field"><label>Răng</label><input name="tooth" /></div>
        <div class="field"><label>SL</label><input name="qty" type="number" min="1" value="1" /></div></div>
        <p class="muted" id="labo-auto">Giá sẽ tự lấy từ bảng giá xưởng.</p>
        <button class="btn btn-gold" type="submit">Lưu phiếu</button></form>`);
      return;
    }
    if (t.dataset.open === 'labo-price') {
      openSheet('Bảng giá xưởng', html`<form id="price-form" class="form-grid">
        <div class="field"><label>Xưởng</label><input name="workshop" required /></div>
        <div class="field"><label>Hạng mục</label><input name="name" required /></div>
        <div class="field"><label>Đơn giá</label><input name="price" required /></div>
        <button class="btn btn-gold" type="submit">Thêm giá</button></form>`);
      return;
    }
    if (t.dataset.appt) { setApptStatus(ui.selectedId, t.dataset.appt); toast('Đã cập nhật lịch hẹn'); closeSheet(); return; }
    if (t.dataset.del) { deleteRecord(t.dataset.del); ui.selectedId = null; toast('Đã xóa hồ sơ'); closeSheet(); return; }
    if (t.dataset.punch) { punchAttendance({ staffId: t.dataset.punch, kind: t.dataset.kind }); toast('Đã chấm công'); return; }
    if (t.dataset.stock) { adjustInventory({ id: t.dataset.stock, delta: Number(t.dataset.delta) }); toast('Đã cập nhật kho'); return; }
    if (t.dataset.copy) {
      const r = records().find((x) => x.id === t.dataset.copy);
      if (r) { await navigator.clipboard.writeText(reminderText(r)); toast('Đã chép tin nhắn'); }
      return;
    }
    if (t.dataset.tooth && ui.selectedId) {
      const r = selectedRecord();
      if (!r) return;
      const chart = { ...(r.emr?.chart || {}) };
      if (chart[t.dataset.tooth]) delete chart[t.dataset.tooth];
      else chart[t.dataset.tooth] = 'Đánh dấu';
      updateEmrChart(r.id, chart, r.version);
      toast(`Răng ${t.dataset.tooth}`);
    }
  } catch (err) {
    toast(err.message || 'Có lỗi', 'error');
  }
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'patient-search') {
    ui.query = ev.target.value;
    refreshPanes();
    const again = $('#patient-search');
    if (again) { again.focus(); again.setSelectionRange(ui.query.length, ui.query.length); }
  }
  if (ev.target.closest('#labo-form') && (ev.target.name === 'workshop' || ev.target.name === 'item' || ev.target.name === 'qty')) {
    const form = $('#labo-form');
    const price = lookupLaboPrice(form.workshop.value, form.item.value);
    const qty = Number(form.qty.value) || 1;
    const el = $('#labo-auto');
    if (el) el.textContent = price ? `Tự tính: ${formatMoney(price.price)} × ${qty} = ${formatMoney(price.price * qty)}` : 'Chưa có giá xưởng cho hạng mục này.';
  }
});

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'branch-switch') {
    const session = getSession();
    if (session?.role !== 'admin') return;
    ui.branch = ev.target.value;
    ui.selectedId = null;
    refreshPanes();
  }
});

document.addEventListener('submit', async (ev) => {
  const form = ev.target;
  ev.preventDefault();
  try {
    if (form.id === 'login-form') {
      await loginClinic({ code: form.code.value, pin: form.pin.value, clinics: getState().clinics });
      ui.branch = getSession().role === 'admin' ? 'ALL' : getSession().branch;
      ui.tab = 'overview';
      render();
      toast('Đăng nhập thành công');
      return;
    }
    if (form.id === 'saas-form') {
      await loginSaas({ email: form.querySelector('#sa-email').value, password: form.querySelector('#sa-pass').value, saas: getState().saas });
      closeSheet();
      render();
      return;
    }
    if (form.id === 'record-form') {
      const follow = form.dataset.follow === '1';
      const existing = form.dataset.id ? records().find((r) => r.id === form.dataset.id) : null;
      const qty = Number(form.qty.value);
      const price = parseMoney(form.price.value);
      const discount = parseMoney(form.discount.value);
      const paid = parseMoney(form.paid.value);
      const editedFirst = { name: form.svcName.value, tooth: form.tooth.value, quantity: qty, unitPrice: price || 0 };
      const services = follow
        ? [{ name: form.svcName.value || 'Tái khám', tooth: form.tooth.value, quantity: qty, unitPrice: price || 0 }]
        : existing?.services?.length
          ? existing.services.map((item, index) => (index === 0 ? { ...item, ...editedFirst } : item))
          : [editedFirst];
      const clinic = getClinic();
      const branch = ui.branch && ui.branch !== 'ALL' ? ui.branch : (clinic?.branches?.[0]?.name || '');
      const payload = {
        id: existing?.id,
        name: form.name.value,
        phone: form.phone.value,
        yob: form.yob.value,
        address: form.address.value,
        doctorName: form.doctorName.value,
        branch,
        services,
        discount: follow ? existing.discount : discount,
        paidAmount: follow ? existing.paidAmount + (paid || 0) : paid,
        paidDelta: follow ? paid : 0,
        method: form.method.value,
        nextAppt: form.nextAppt.value,
        apptTime: form.apptTime.value,
        notes: form.notes.value,
        followUp: follow,
        emr: {
          chiefComplaint: form.notes.value,
          diagnosis: form.svcName.value,
          chart: existing?.emr?.chart || {},
          plan: form.svcName.value
        }
      };
      if (follow && existing) {
        payload.services = services;
        payload.paidAmount = existing.paidAmount + (paid || 0);
      }
      const saved = saveRecord(payload, { expectedVersion: form.dataset.version ? Number(form.dataset.version) : undefined });
      ui.selectedId = saved.id;
      closeSheet();
      toast('Đã lưu hồ sơ');
      return;
    }
    if (form.id === 'pay-form') {
      collectPayment({ recordId: form.dataset.id, amount: parseMoney(form.amount.value), method: form.method.value, expectedVersion: Number(form.dataset.version) });
      closeSheet();
      toast('Đã lập phiếu thu');
      return;
    }
    if (form.id === 'expense-form') {
      saveExpense({ category: form.category.value, amount: parseMoney(form.amount.value), note: form.note.value, type: form.type.value });
      closeSheet(); toast('Đã ghi sổ quỹ'); return;
    }
    if (form.id === 'inv-form') {
      adjustInventory({ name: form.name.value, delta: Number(form.qty.value), unit: form.unit.value });
      closeSheet(); toast('Đã nhập kho'); return;
    }
    if (form.id === 'labo-form') {
      saveLaboOrder({ patientName: form.patientName.value, workshop: form.workshop.value, item: form.item.value, tooth: form.tooth.value, qty: Number(form.qty.value) });
      closeSheet(); toast('Đã lưu phiếu labo'); return;
    }
    if (form.id === 'price-form') {
      saveLaboPrice({ workshop: form.workshop.value, name: form.name.value, price: parseMoney(form.price.value) });
      closeSheet(); toast('Đã lưu bảng giá'); return;
    }
  } catch (err) {
    toast(err.message || 'Không lưu được', 'error');
  }
});

boot();
