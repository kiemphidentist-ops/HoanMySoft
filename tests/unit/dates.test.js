import test from 'node:test';
import assert from 'node:assert/strict';
import { localIsoDate, addLocalDays } from '../../js/dates.js';

test('localIsoDate uses the local calendar day, not UTC', () => {
  const sample = new Date(2026, 11, 31, 1, 15, 0);
  assert.equal(localIsoDate(sample), '2026-12-31');
});

test('addLocalDays stays on the local calendar', () => {
  const sample = new Date(2026, 11, 31, 1, 15, 0);
  assert.equal(addLocalDays(1, sample), '2027-01-01');
  assert.equal(addLocalDays(-1, sample), '2026-12-30');
});
