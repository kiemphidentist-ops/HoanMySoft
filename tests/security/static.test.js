import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    if (['node_modules', '.git', 'theme-hoanmysoft-sanitized.xml'].includes(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

test('no live Firebase keys or hoanmycrm project wiring in app source', () => {
  const files = walk(ROOT).filter((f) => /\.(js|html|css|json|md|webmanifest)$/.test(f));
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(/AIza[0-9A-Za-z_-]{20,}/.test(text), false, file);
    if (!file.endsWith('README.md') && !file.includes(`${path.sep}tests${path.sep}`) && !file.endsWith('TEST-REPORT.md')) {
      assert.equal(text.includes('hoanmycrm.firebaseapp.com'), false, file);
    }
  }
});

test('client bundle does not contain demo PIN or SAAS password literals', () => {
  const clientFiles = walk(path.join(ROOT, 'js')).concat([path.join(ROOT, 'index.html')]);
  const banned = ['246810', '135790', '112233', '445566', '778899', 'DemoSaas#2026'];
  for (const file of clientFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const secret of banned) {
      assert.equal(text.includes(secret), false, `${file} contains ${secret}`);
    }
  }
});

test('UI source has no visible SAAS admin label', () => {
  const app = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(/Quản trị SAAS|Quản lý Khách hàng \(SaaS\)|SUPER ADMIN/i.test(app + html), false);
});

test('theme XML remains in the repository', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'theme-hoanmysoft-sanitized.xml')), true);
});
