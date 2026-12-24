export const MAX_MONEY = 1_000_000_000_000; // 1 nghìn tỷ — chặn overflow

export function parseMoney(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    return value;
  }
  const raw = String(value ?? '').trim();
  if (!raw) return 0;
  const normalized = raw.replace(/\s/g, '').replace(/\./g, '').replace(/,/g, '');
  if (!/^-?\d+$/.test(normalized)) return null;
  const n = Number(normalized);
  if (!Number.isFinite(n)) return null;
  return n;
}

export function assertMoney(value, { allowZero = true, allowNegative = false, label = 'Số tiền' } = {}) {
  const n = typeof value === 'number' ? value : parseMoney(value);
  if (n == null || !Number.isFinite(n)) {
    throw new Error(`${label} không hợp lệ.`);
  }
  if (!Number.isInteger(n)) {
    throw new Error(`${label} phải là số nguyên (đồng).`);
  }
  if (!allowNegative && n < 0) {
    throw new Error(`${label} không được âm.`);
  }
  if (!allowZero && n === 0) {
    throw new Error(`${label} phải lớn hơn 0.`);
  }
  if (Math.abs(n) > MAX_MONEY) {
    throw new Error(`${label} vượt quá giới hạn cho phép.`);
  }
  return n;
}

export function formatMoney(value) {
  const n = Number(value) || 0;
  return `${Math.round(n).toLocaleString('vi-VN')}đ`;
}

export function calcBill({ services = [], discount = 0, paidAmount = 0, warranty = false }) {
  const subtotal = (services || []).reduce((sum, s) => {
    if (!s || s.isFollowUpRow) return sum;
    const qty = Number(s.quantity) || 0;
    const price = Number(s.unitPrice) || 0;
    return sum + qty * price;
  }, 0);
  const disc = warranty ? subtotal : Number(discount) || 0;
  const grandTotal = Math.max(0, subtotal - disc);
  const paid = Number(paidAmount) || 0;
  const remaining = grandTotal - paid;
  return { subtotal, discount: disc, grandTotal, paidAmount: paid, remainingDebt: remaining };
}

export function validateBillInputs({ services, discount, paidAmount, warranty }) {
  if (!Array.isArray(services) || services.length === 0) {
    throw new Error('Cần ít nhất một dịch vụ.');
  }
  services.forEach((s, i) => {
    const qty = Number(s.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
      throw new Error(`Số lượng dịch vụ #${i + 1} phải từ 1 đến 999.`);
    }
    assertMoney(s.unitPrice, { label: `Đơn giá dịch vụ #${i + 1}` });
  });
  const disc = assertMoney(discount || 0, { label: 'Giảm giá' });
  const paid = assertMoney(paidAmount || 0, { label: 'Số tiền đã thu' });
  const bill = calcBill({ services, discount: disc, paidAmount: paid, warranty });
  if (disc > bill.subtotal) throw new Error('Giảm giá không được vượt tổng dịch vụ.');
  if (paid > bill.grandTotal) throw new Error('Số tiền thu không được lớn hơn thành tiền.');
  if (bill.remainingDebt < 0) throw new Error('Công nợ không được âm.');
  return bill;
}
