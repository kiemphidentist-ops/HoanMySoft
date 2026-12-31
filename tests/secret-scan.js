import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('.');
const SKIP = new Set(['node_modules', '.git', 'playwright-report', 'test-results']);
const findings = [];

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full);
    else scan(full);
  }
}

function scan(file) {
  if (file.endsWith('theme-hoanmysoft-sanitized.xml')) return;
  if (!/\.(js|html|css|json|md|env|txt|webmanifest)$/.test(file)) return;
  const text = fs.readFileSync(file, 'utf8');
  const rules = [
    [/AIza[0-9A-Za-z_-]{20,}/g, 'Google API key'],
    [/-----BEGIN (RSA |OPENSSH )?PRIVATE KEY-----/g, 'Private key'],
    [/ghp_[A-Za-z0-9]{20,}/g, 'GitHub token']
  ];
  for (const [re, label] of rules) {
    if (re.test(text)) findings.push(`${label}: ${path.relative(ROOT, file)}`);
  }
}

walk(ROOT);
if (findings.length) {
  console.error(findings.join('\n'));
  process.exit(1);
}
console.log('Secret scan clean');
