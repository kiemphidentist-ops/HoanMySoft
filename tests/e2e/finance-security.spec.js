import { test, expect } from '@playwright/test';
import { DEMO, login } from '../helpers.js';

test('rejects negative and overflow payment', async ({ page }) => {
  await login(page, DEMO.clinic, DEMO.adminPin);
  await page.click('[data-tab="medical"]');
  await page.click('text=Trần Văn Hùng');
  await page.click('[data-open="pay"]');
  await page.fill('#pay-form [name="amount"]', '-1000');
  await page.click('#pay-form button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('không được âm');
  await page.fill('#pay-form [name="amount"]', '9999999999999');
  await page.click('#pay-form button[type="submit"]');
  await expect(page.locator('#toast')).toContainText(/vượt|giới hạn/);
});

test('XSS payload in patient name is escaped', async ({ page }) => {
  await login(page, DEMO.clinic, DEMO.adminPin);
  await page.click('[data-tab="medical"]');
  await page.click('[data-open="new-record"]');
  const payload = '<img src=x onerror=alert(1)>';
  await page.fill('#record-form [name="name"]', payload);
  await page.fill('#record-form [name="phone"]', '0901777666');
  await page.fill('#record-form [name="svcName"]', 'Khám');
  await page.fill('#record-form [name="qty"]', '1');
  await page.fill('#record-form [name="price"]', '100000');
  await page.fill('#record-form [name="paid"]', '0');
  await page.click('#record-form button[type="submit"]');
  await page.click('[data-tab="medical"]');
  await page.fill('#patient-search', 'img');
  const html = await page.locator('.main').innerHTML();
  expect(html).not.toContain('<img src=x');
  expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  expect(dialogs).toEqual([]);
});

test('CSP and security headers are present', async ({ request }) => {
  const res = await request.get('/');
  const csp = res.headers()['content-security-policy'] || '';
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(res.headers()['x-frame-options']).toBe('DENY');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
});
