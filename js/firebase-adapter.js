import { readFirebaseConfig } from './config.js';

/**
 * Adapter Firebase tùy chọn. Mặc định không kết nối.
 * Không nhúng projectId/apiKey thật. Chỉ bật khi trang triển khai
 * cung cấp window.HM_FIREBASE_CONFIG hợp lệ — và vẫn không gọi project hoanmycrm từ bản demo này.
 */
export function getDataMode() {
  const cfg = readFirebaseConfig();
  if (!cfg.ready) return { mode: 'demo', reason: 'Chưa cấu hình Firebase — chạy dữ liệu mẫu offline.' };
  if (cfg.projectId === 'hoanmycrm') {
    return { mode: 'demo', reason: 'Bản xem trước không kết nối project vận hành.' };
  }
  return { mode: 'firebase-ready', reason: 'Đã có cấu hình. Cần backend/rules riêng trước khi bật ghi thật.', config: { projectId: cfg.projectId } };
}
