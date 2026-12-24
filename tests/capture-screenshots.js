import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { DEMO } from './helpers.js';

const OUT = '/opt/cursor/artifacts';
fs.mkdirSync(OUT, { recursive: true });

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch('http://127.0.0.1:4173/');
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Server not ready');
}

async function login(page, pin = DEMO.adminPin) {
  await page.goto('http://127.0.0.1:4173/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto('http://127.0.0.1:4173/');
  await page.fill('#login-code', 'DEMO');
  await page.fill('#login-pin', pin);
  await page.click('button[type="submit"]');
  await page.waitForSelector('.shell');
  await page.waitForTimeout(3000);
}

const server = spawn('node', ['server.js'], { stdio: 'ignore' });
try {
  await waitForServer();
  const browser = await chromium.launch();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await mobile.goto('http://127.0.0.1:4173/');
  await mobile.screenshot({ path: path.join(OUT, 'mobile_login_v3.png'), fullPage: true });
  await login(mobile);
  await mobile.screenshot({ path: path.join(OUT, 'mobile_dashboard_v3.png'), fullPage: true });
  await mobile.click('.bottom-nav [data-tab="medical"]');
  await mobile.click('text=Trần Văn Hùng');
  await mobile.waitForSelector('.sheet');
  await mobile.screenshot({ path: path.join(OUT, 'mobile_patient_emr_v3.png'), fullPage: true });
  await mobile.click('.sheet button[data-close-sheet]');
  await mobile.click('.bottom-nav [data-tab="appointments"]');
  await mobile.screenshot({ path: path.join(OUT, 'mobile_appointments_v3.png'), fullPage: true });
  await mobile.click('.bottom-nav [data-tab="finance"]');
  await mobile.screenshot({ path: path.join(OUT, 'mobile_billing_v3.png'), fullPage: true });

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await login(desktop);
  await desktop.screenshot({ path: path.join(OUT, 'desktop_dashboard_v3.png') });
  await desktop.click('.rail [data-tab="medical"]');
  await desktop.click('text=Trần Văn Hùng');
  await desktop.locator('.detail').evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await desktop.screenshot({ path: path.join(OUT, 'desktop_patient_emr_billing_v3.png') });
  await desktop.click('.rail [data-tab="appointments"]');
  await desktop.screenshot({ path: path.join(OUT, 'desktop_appointments_v3.png') });
  await desktop.click('.rail [data-tab="expenses"]');
  await desktop.screenshot({ path: path.join(OUT, 'desktop_cashbook_v3.png') });
  await desktop.click('.rail [data-tab="labo"]');
  await desktop.screenshot({ path: path.join(OUT, 'desktop_labo_v3.png') });

  await browser.close();
  console.log('Screenshots saved to', OUT);
} finally {
  server.kill();
}
