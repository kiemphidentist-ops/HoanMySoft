import { test, expect } from '@playwright/test';
import { DEMO, login } from '../helpers.js';

async function noHorizontalOverflow(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test('mobile 390x844 has bottom nav, large targets, no overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, DEMO.clinic, DEMO.adminPin);
  await expect(page.locator('.bottom-nav')).toBeVisible();
  await expect(page.locator('.rail')).toBeHidden();
  const box = await page.locator('.bottom-nav button').first().boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
  await noHorizontalOverflow(page);
  await page.click('.bottom-nav [data-tab="medical"]');
  await page.click('text=Nguyễn Thị Mai');
  await expect(page.locator('.sheet')).toBeVisible();
  await noHorizontalOverflow(page);
});

test('desktop 1440x900 and 1280x800 keep split pane', async ({ page }) => {
  for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(vp);
    await login(page, DEMO.clinic, DEMO.adminPin);
    await expect(page.locator('.rail')).toBeVisible();
    await expect(page.locator('.detail')).toBeVisible();
    await expect(page.locator('.bottom-nav')).toBeHidden();
    await page.click('.rail [data-tab="medical"]');
    await page.click('text=Trần Văn Hùng');
    await expect(page.locator('.detail')).toContainText('Trần Văn Hùng');
    await expect(page.locator('.detail')).toContainText('Thu tiền');
    await noHorizontalOverflow(page);
  }
});
