/**
 * Cấu hình Firebase dạng plug-in.
 * Mặc định để trống → ứng dụng chạy chế độ demo/offline.
 * Không đặt khóa thật trong mã nguồn. Nạp từ window.HM_FIREBASE_CONFIG
 * (do trang chủ nhúng lúc triển khai) hoặc để trống.
 */
export function readFirebaseConfig() {
  const fromWindow = (typeof window !== 'undefined' && window.HM_FIREBASE_CONFIG) || {};
  const cfg = {
    apiKey: String(fromWindow.apiKey || '').trim(),
    authDomain: String(fromWindow.authDomain || '').trim(),
    projectId: String(fromWindow.projectId || '').trim(),
    storageBucket: String(fromWindow.storageBucket || '').trim(),
    messagingSenderId: String(fromWindow.messagingSenderId || '').trim(),
    appId: String(fromWindow.appId || '').trim()
  };
  const ready = Boolean(cfg.apiKey && cfg.projectId && cfg.appId && cfg.apiKey !== '__REPLACE_WITH_SECRET__');
  return { ...cfg, ready, mode: ready ? 'firebase' : 'demo' };
}

export const APP_META = {
  name: 'Hoàn Mỹ CRM',
  shortName: 'HoanMySoft',
  version: '2.0.0'
};
