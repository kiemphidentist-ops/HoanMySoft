import { test, expect } from '@playwright/test';
import { DEMO, login } from '../helpers.js';

test('rejects bad PIN and accepts admin demo login', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.fill('#login-code', 'DEMO');
  await page.fill('#login-pin', '000000');
  await page.click('button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('PIN');
  await login(page, DEMO.clinic, DEMO.adminPin);
  await expect(page.locator('.topbar h1')).toContainText('Hoàn Mỹ');
});

test('staff cannot see other branch patients or finance', async ({ page }) => {
  await login(page, DEMO.clinic, DEMO.staffQ1);
  await page.click('[data-tab="medical"]');
  await expect(page.locator('.main')).toContainText('Nguyễn Thị Mai');
  await expect(page.locator('.main')).not.toContainText('Phạm Thu Hà');
  await expect(page.locator('.main')).not.toContainText('Khách chi nhánh khác');
  await page.click('[data-tab="finance"]');
  await expect(page.locator('.main')).toContainText('không có quyền');
});

test('hidden SAAS gate is absent from UI until hash or 5 taps', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).not.toContainText('Quản trị SAAS');
  await expect(page.locator('#saas-form')).toHaveCount(0);
  await page.goto('/#saas');
  await expect(page.locator('#saas-form')).toBeVisible();
});
