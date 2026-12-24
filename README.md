# Hoàn Mỹ CRM · HoanMySoft

Phần mềm quản lý phòng khám nha khoa, viết lại thành ứng dụng web hiện đại từ cấu trúc theme gốc `theme-hoanmysoft-sanitized.xml` (file gốc được giữ nguyên trong repo).

Giao diện tiếng Việt, chạy như ứng dụng điện thoại (thanh điều hướng dưới, bottom sheet) và không gian làm việc một màn hình trên máy tính (thanh trái + danh sách + panel chi tiết bên phải).

## Phân hệ giữ từ HoanMySoft

- Tổng quan phòng khám
- Hồ sơ khách hàng và bệnh án điện tử, sơ đồ răng FDI
- Lịch hẹn, tái khám, nhắc Zalo/SMS
- Doanh thu, công nợ, phiếu thu
- Sổ quỹ
- Kho vật tư
- Labo tự tính tiền theo bảng giá xưởng
- Nhân sự và chấm công
- Nhiều chi nhánh và phân quyền quản trị / chủ chi nhánh / lễ tân

## Chạy local (chế độ demo, không cần Firebase)

```bash
npm install
npx playwright install chromium
npm start
```

Mở http://127.0.0.1:4173

Ứng dụng mặc định chạy **dữ liệu mẫu offline**. Không kết nối project Firebase vận hành.

### Tài khoản demo (chỉ dùng cho bản xem trước)

| Vai trò | Mã phòng khám | PIN / mật khẩu |
|---|---|---|
| Quản trị | `DEMO` | `246810` |
| Chủ chi nhánh Quận 1 | `DEMO` | `135790` |
| Lễ tân Quận 1 | `DEMO` | `112233` |
| Chủ chi nhánh Thủ Đức | `DEMO` | `445566` |
| Lễ tân Thủ Đức | `DEMO` | `778899` |

Cổng điều hành ẩn: mở `/#saas` hoặc chạm logo 5 lần trong 3 giây, rồi đăng nhập bằng email/mật khẩu demo trong tài liệu nội bộ của người triển khai. Không có nút hay chữ quản trị hệ thống trên giao diện.

PIN và mật khẩu **không** được ghi trong mã client; client chỉ lưu hash SHA-256.

## Kiểm thử

```bash
npm test
npm run scan:secrets
npx playwright test
```

Báo cáo 10 vòng: `docs/TEST-REPORT-10-ROUNDS.md`.

## Kết nối Firebase an toàn

1. Không dán API key vào file JS/HTML trong repo.
2. Tạo project Firebase **mới** cho môi trường đích. Không dùng lại khóa đã lộ.
3. Bật Authentication + Firestore Security Rules theo `clinicId` và vai trò. Khóa web Firebase không thay thế Rules.
4. Nạp cấu hình lúc triển khai qua `window.HM_FIREBASE_CONFIG` trên máy chủ, hoặc biến môi trường phía server. Xem `.env.example`.
5. Bản xem trước này **cố ý không ghi** lên Firebase. Adapter `js/firebase-adapter.js` từ chối project vận hành và giữ chế độ demo nếu chưa cấu hình.
6. Không commit `.env`, khóa, token, hay dữ liệu bệnh nhân thật.

## Cấu trúc

- `index.html`, `css/app.css`, `js/` — ứng dụng
- `server.js` — máy chủ tĩnh kèm CSP và security headers
- `theme-hoanmysoft-sanitized.xml` — theme Blogger gốc đã làm sạch
- `tests/` — unit, bảo mật, Playwright E2E

## Cảnh báo

Repo này có thể chứa mã quản lý dữ liệu khám chữa bệnh. Không đưa dữ liệu bệnh nhân thật lên GitHub công khai. Không triển khai bản demo lên site Blogger đang chạy.
