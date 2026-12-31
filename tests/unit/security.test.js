import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, html, safeJsonParse, sanitizeClinicCode } from '../../js/security.js';

test('escapeHtml neutralizes tags and quotes', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(escapeHtml(`"'` + '`'), '&quot;&#39;&#96;');
});

test('html template escapes interpolations', () => {
  const out = html`<div>${'<script>alert(1)</script>'}</div>`;
  assert.equal(out.includes('<script>'), false);
  assert.equal(out.includes('&lt;script&gt;'), true);
});

test('safeJsonParse blocks prototype pollution keys', () => {
  assert.equal(safeJsonParse('{"__proto__": {"admin": true}}'), null);
  assert.equal(safeJsonParse('{"constructor": {"prototype": {}}}'), null);
  assert.deepEqual(safeJsonParse('{"ok":1}'), { ok: 1 });
});

test('clinic code sanitizer strips XSS payloads', () => {
  assert.equal(sanitizeClinicCode('de<script>mo'), 'DESCRIPTMO');
  assert.equal(sanitizeClinicCode('demo'), 'DEMO');
});
