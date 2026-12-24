import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMoney, assertMoney, calcBill, validateBillInputs } from '../../js/money.js';

test('parseMoney accepts Vietnamese grouping', () => {
  assert.equal(parseMoney('1.500.000'), 1500000);
  assert.equal(parseMoney(''), 0);
});

test('rejects negative and overflow amounts', () => {
  assert.throws(() => assertMoney(-1, { label: 'Thu' }));
  assert.throws(() => assertMoney(2_000_000_000_000, { label: 'Thu' }));
  assert.equal(assertMoney(0), 0);
});

test('debt cannot go negative and discount cannot exceed subtotal', () => {
  const services = [{ name: 'Trám', quantity: 1, unitPrice: 450000 }];
  assert.throws(() => validateBillInputs({ services, discount: 500000, paidAmount: 0 }));
  assert.throws(() => validateBillInputs({ services, discount: 0, paidAmount: 500000 }));
  const bill = calcBill({ services, discount: 50000, paidAmount: 200000 });
  assert.equal(bill.grandTotal, 400000);
  assert.equal(bill.remainingDebt, 200000);
});
