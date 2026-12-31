import { test, expect } from '@playwright/test';
import { DEMO, login } from '../helpers.js';

test.beforeEach(async ({ page }) => {
  await login(page, DEMO.clinic, DEMO.adminPin);
});

test('create patient, mark tooth, collect payment', async ({ page }) => {
  await page.click('[data-tab="medical"]');
  await page.click('[data-open="new-record"]');
  await page.fill('#record-form [name="name"]', 'Ngô Bảo Châu');
  await page.fill('#record-form [name="phone"]', '0901888777');
  await page.fill('#record-form [name="svcName"]', 'Trám răng');
  await page.fill('#record-form [name="tooth"]', '26');
  await page.fill('#record-form [name="qty"]', '1');
  await page.fill('#record-form [name="price"]', '450000');
  await page.fill('#record-form [name="discount"]', '0');
  await page.fill('#record-form [name="paid"]', '200000');
  await page.click('#record-form button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('Đã lưu');
  await page.click('[data-tab="medical"]');
  await page.fill('#patient-search', 'Ngô Bảo Châu');
  await expect(page.locator('.main')).toContainText('Ngô Bảo Châu');
  await page.click('text=Ngô Bảo Châu');
  const detail = page.locator('.detail, .sheet');
  await expect(detail).toContainText('Bệnh án điện tử');
  await page.locator('.tooth[data-tooth="26"]').first().click();
  await page.click('[data-open="pay"]');
  await page.fill('#pay-form [name="amount"]', '250000');
  await page.click('#pay-form button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('phiếu thu');
});

test('appointments today and reminder helpers', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.rail [data-tab="appointments"]');
  await expect(page.locator('.main')).toContainText('Nguyễn Thị Mai');
  await page.click('.rail [data-tab="reminders"]');
  await expect(page.locator('.main')).toContainText('Zalo');
  await expect(page.locator('.main')).toContainText('SMS');
});

test('editing a multi-service record keeps every service', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.rail [data-tab="medical"]');
  await page.click('text=Trần Văn Hùng');
  await page.click('[data-open="edit"]');
  await expect(page.locator('#record-form')).toContainText('Chụp X-quang');
  await page.fill('#record-form [name="notes"]', 'Còn ê buốt răng 16, đã dặn tái khám');
  await page.click('#record-form button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('Đã lưu');
  await expect(page.locator('.detail')).toContainText('Chụp X-quang');
  await expect(page.locator('.detail')).toContainText('Trám răng composite');
});

test('new patient is saved to the selected branch', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.selectOption('#branch-switch', 'Thủ Đức');
  await page.click('.rail [data-tab="medical"]');
  await page.click('[data-open="new-record"]');
  await page.fill('#record-form [name="name"]', 'Khách Thủ Đức Mới');
  await page.fill('#record-form [name="phone"]', '0901666555');
  await page.fill('#record-form [name="svcName"]', 'Khám tổng quát');
  await page.fill('#record-form [name="qty"]', '1');
  await page.fill('#record-form [name="price"]', '200000');
  await page.fill('#record-form [name="paid"]', '0');
  await page.click('#record-form button[type="submit"]');
  await expect(page.locator('.main')).toContainText('Khách Thủ Đức Mới');
  await expect(page.locator('.main')).toContainText('Thủ Đức');
});

test('follow-up payment appears in the receipt list', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.rail [data-tab="medical"]');
  await page.click('text=Trần Văn Hùng');
  await page.click('[data-open="follow"]');
  await page.fill('#record-form [name="svcName"]', 'Tái khám');
  await page.fill('#record-form [name="qty"]', '1');
  await page.fill('#record-form [name="price"]', '100000');
  await page.fill('#record-form [name="paid"]', '100000');
  await page.click('#record-form button[type="submit"]');
  await page.click('.rail [data-tab="finance"]');
  await expect(page.locator('.main')).toContainText('Trần Văn Hùng');
  await expect(page.locator('.main')).toContainText('100.000đ');
});

test('mobile inventory sheet can adjust stock', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('.bottom-nav [data-tab="more"]');
  await page.click('.more-grid [data-tab="inventory"]');
  await page.click('text=Composite A2');
  await expect(page.locator('.sheet')).toContainText('Xuất 1');
  await page.click('.sheet [data-stock][data-delta="-1"]');
  await expect(page.locator('#toast')).toContainText('kho');
});

test('labo auto price, inventory, timekeeping', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.click('.rail [data-tab="labo"]');
  await page.click('[data-open="labo"]');
  await page.fill('#labo-form [name="patientName"]', 'Võ Minh Đức');
  await page.fill('#labo-form [name="workshop"]', 'Xưởng Sứ Việt');
  await page.fill('#labo-form [name="item"]', 'Răng sứ zirconia');
  await page.fill('#labo-form [name="qty"]', '2');
  await page.locator('#labo-form [name="qty"]').dispatchEvent('input');
  await expect(page.locator('#labo-auto')).toContainText('1.800.000');
  await page.click('#labo-form button[type="submit"]');
  await expect(page.locator('#toast')).toContainText('labo');

  await page.click('.rail [data-tab="inventory"]');
  await page.click('text=Composite A2');
  await page.click('[data-stock][data-delta="-1"]');
  await expect(page.locator('#toast')).toContainText('kho');

  await page.click('.rail [data-tab="hr"]');
  await page.locator('article.row-card', { hasText: 'Lễ tân Ngọc Anh' }).locator('[data-punch][data-kind="out"]').click();
  await expect(page.locator('#toast')).toContainText('chấm công');
});
