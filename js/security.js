const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;'
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"'`]/g, (ch) => ESCAPE_MAP[ch]);
}

export function escapeAttr(value) {
  return escapeHtml(value).replace(/\n/g, '&#10;');
}

export function raw(html) {
  return { __raw: true, html: String(html ?? '') };
}

function renderValue(value) {
  if (value == null || value === false) return '';
  if (Array.isArray(value)) return value.map(renderValue).join('');
  if (typeof value === 'object' && value.__raw) return value.html;
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i += 1) {
    out += renderValue(values[i]) + strings[i + 1];
  }
  return out;
}

export function setHtml(el, markup) {
  if (!el) return;
  el.innerHTML = markup;
}

export function text(el, value) {
  if (!el) return;
  el.textContent = value == null ? '' : String(value);
}

export function sanitizeClinicCode(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

export function sanitizePhone(value) {
  return String(value || '').replace(/[^\d+]/g, '').slice(0, 15);
}

export function isSafeId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

export function safeJsonParse(text, fallback = null) {
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object') {
      if (Object.prototype.hasOwnProperty.call(parsed, '__proto__')) return fallback;
      if (Object.prototype.hasOwnProperty.call(parsed, 'constructor')) return fallback;
      if (Object.prototype.hasOwnProperty.call(parsed, 'prototype')) return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function cloneSafe(value) {
  return safeJsonParse(JSON.stringify(value), null);
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function timingSafeEqual(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

export function randomId(prefix = 'id') {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `${prefix}_${[...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
