export const DEMO = {
  clinic: 'DEMO',
  adminPin: process.env.HM_DEMO_ADMIN_PIN || '246810',
  ownerQ1: process.env.HM_DEMO_OWNER_Q1 || '135790',
  staffQ1: process.env.HM_DEMO_STAFF_Q1 || '112233',
  ownerTd: process.env.HM_DEMO_OWNER_TD || '445566',
  staffTd: process.env.HM_DEMO_STAFF_TD || '778899',
  saasEmail: 'demo-admin@hoanmysoft.local',
  saasPass: process.env.HM_DEMO_SAAS_PASS || 'DemoSaas#2026'
};

export async function login(page, code, pin) {
  await page.goto('/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto('/');
  await page.fill('#login-code', code);
  await page.fill('#login-pin', pin);
  await page.click('button[type="submit"]');
  await page.waitForSelector('.shell');
}
