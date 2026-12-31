# Hoàn Mỹ CRM · HoanMySoft

Phần mềm quản lý phòng khám nha khoa, viết lại thành ứng dụng web hiện đại từ cấu trúc theme gốc `theme-hoanmysoft-sanitized.xml`. Theme Blogger đã làm sạch vẫn nằm trong repo để lưu trữ và đối chiếu.

Giao diện tiếng Việt, chạy như ứng dụng điện thoại (thanh điều hướng dưới, bottom sheet) và không gian làm việc một màn hình trên máy tính (thanh trái + danh sách + panel chi tiết bên phải).

## Theme gốc trong repo

- Theme live Blogger phiên bản `20261229v15` lấy từ https://www.hoanmysoft.com ngày 29/12/2026.
- File gốc (chưa làm sạch): 1.953.251 byte, SHA256 `e3636b5c6083f6182db4c726b0919bc12833da2e1307dce2a4067498d4658a92`.
- `theme-hoanmysoft-sanitized.xml` — theme đã làm sạch (1.953.235 byte, SHA256 `22b1819bc3e4092b41d3dc3f0cac727c8e8acecc5fe5b04075ac97ec32cb32d7`), XML parse được.
- 1 khóa Firebase Web API key trong theme đã thay bằng `__REPLACE_WITH_SECRET__`.
- Theme live gọi Cloud Functions (`clinicLogin` và các hàm liên quan). Repo này không chứa mã Functions hay Firestore Rules của site live.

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

## Khôi phục theme Blogger

1. Lấy `theme-hoanmysoft-sanitized.xml`, thay `__REPLACE_WITH_SECRET__` bằng Firebase Web API key của môi trường đích.
2. Bảo đảm project Firebase đích đã triển khai Cloud Functions và Firestore Security Rules tương ứng với site live.
3. Sao lưu theme hiện tại trên Blogger trước khi thay.
4. Dán theme vào Blogger, rồi kiểm tra trang chủ, đăng nhập, bệnh án, lịch hẹn, labo và phân quyền trên dữ liệu thử.

## Cấu trúc

- `index.html`, `css/app.css`, `js/` — ứng dụng
- `server.js` — máy chủ tĩnh kèm CSP và security headers
- `theme-hoanmysoft-sanitized.xml` — theme Blogger đã làm sạch
- `tests/` — unit, bảo mật, Playwright E2E

## Cảnh báo

- Không commit khóa thật, mật khẩu, token hay file `.env`.
- Repo này có thể chứa mã quản lý dữ liệu khám chữa bệnh. Không đưa dữ liệu bệnh nhân thật lên GitHub công khai.
- Không triển khai bản demo lên site Blogger đang chạy.
