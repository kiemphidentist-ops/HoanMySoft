# HoanMySoft — bản lưu GitHub đã làm sạch

Bản sao theme Blogger của HoanMySoft (phần mềm quản lý phòng khám nha khoa), đã làm sạch bí mật để lưu trữ mã nguồn an toàn. Nhánh này nâng bộ chọn dịch vụ lên phiên bản `20261230v16`. Theme live lúc lấy mã nguồn là `20261229v15` trên https://www.hoanmysoft.com.

## Nguồn

- Theme gốc live Blogger phiên bản `20261229v15` lấy từ https://www.hoanmysoft.com ngày 29/12/2026.
- File gốc (chưa làm sạch): 1.953.251 byte, SHA256 `e3636b5c6083f6182db4c726b0919bc12833da2e1307dce2a4067498d4658a92`.
- Phiên bản trong theme nhánh này: meta `hm-version` và `window.HM_VERSION` đều là `20261230v16`.
- Bước Điều trị dùng lưới nhóm dịch vụ dựng từ bảng giá của phòng khám. Ô `#m_service_select` vẫn còn để tương thích; nếu bộ chọn mới không khởi tạo được thì dropdown cũ hiện lại.

## File trong thư mục

- `theme-hoanmysoft-sanitized.xml` — theme đã làm sạch, XML parse được. Bản `20261230v16` thêm bộ chọn dịch vụ theo nhóm trên nền theme live `20261229v15`.
- `README.md` — file này.

## Đã làm sạch gì

- 1 khóa Firebase Web API key trong `firebaseConfig` đã thay bằng `__REPLACE_WITH_SECRET__`. Đây là khác biệt duy nhất so với file gốc live (file gốc dài hơn 16 byte).
- `IMGBB_API_KEY` và `SAAS_PAYMENT_TOKEN` trong `window.HM_CONFIG` đang để trống; token/khóa cũ đã được gỡ khỏi mã nguồn.
- Không phát hiện mật khẩu, token hay secret gán cứng nào khác có giá trị. Không phát hiện dữ liệu bệnh nhân (hồ sơ, tên thật, số điện thoại bệnh nhân) trong code. Các chuỗi như `VD: Nguyễn Văn An` / `0909123456` chỉ là placeholder giao diện. Số `0909664589` là số Zalo/hỗ trợ và tài khoản nhận thanh toán SaaS hiển thị công khai trên website.
- Lưu ý: `projectId`, `authDomain`, `storageBucket`, `messagingSenderId`, `appId` của Firebase vẫn còn trong bản sạch vì là định danh cấu hình phía trình duyệt, không phải khóa bí mật. URL Google Apps Script thanh toán SaaS cũng còn vì đó là endpoint công khai phía trình duyệt; token xác thực đi kèm đang để trống. Bảo mật thật nằm ở Firebase Security Rules, Cloud Functions và phân quyền.

## Phụ thuộc máy chủ (không có trong repo)

Theme `20261229v15` gọi các Cloud Functions Firebase phía máy chủ mà site live đang dùng, gồm `clinicLogin` và các hàm liên quan (`verifyPin`, `saveClinicSettings`, `adminSaveClinic`, `adminResetPin`, `adminMigratePins`, `createOrder`, `createTrial`). Đăng nhập phòng khám kiểm tra PIN trên máy chủ rồi nhận custom token; trình duyệt không tự xác thực PIN.

Repo này **không** chứa mã Cloud Functions, cấu hình Functions, hay Firestore Security Rules của site live. Khôi phục theme mà thiếu các hàm và rules đó thì đăng nhập, phân quyền và đọc/ghi dữ liệu sẽ không hoạt động như trên hoanmysoft.com.

## Cảnh báo bắt buộc

- TUYỆT ĐỐI không commit khóa thật, mật khẩu, token hay file `.env` vào GitHub, kể cả repo riêng. Khóa từng nằm trong template phía trình duyệt phải coi như đã lộ và xoay khóa mới.
- Không đặt khóa mới trở lại theme/JavaScript phía trình duyệt. Khóa cần giữ ở phía máy chủ (backend/secret store).
- Repo chứa code phần mềm quản lý dữ liệu khám chữa bệnh: giữ repo ở chế độ riêng tư, bật xác thực hai lớp cho tài khoản GitHub.

## Cách khôi phục

1. Lấy `theme-hoanmysoft-sanitized.xml`, thay `__REPLACE_WITH_SECRET__` bằng Firebase Web API key của môi trường đích (lấy từ Firebase Console). Không dùng lại khóa cũ nếu đã xoay khóa.
2. Bảo đảm project Firebase đích đã triển khai các Cloud Functions (`clinicLogin` và các hàm liên quan ở trên) cùng Firestore Security Rules tương ứng với site live. Các thành phần máy chủ này không nằm trong repo.
3. Sao lưu theme hiện tại trên Blogger trước khi thay.
4. Dán theme vào Blogger (Chủ đề → Tùy chỉnh → Chỉnh sửa HTML) hoặc khôi phục từ file, rồi kiểm tra trang chủ và một bài viết. Xác nhận meta `hm-version` là `20261230v16`.
5. Kiểm tra đăng nhập phòng khám (`clinicLogin`), bệnh án, lịch hẹn, labo và phân quyền chi nhánh trên dữ liệu thử trước khi dùng thật.
6. Nếu cần tải ảnh hoặc thanh toán SaaS tự động, cấu hình `IMGBB_API_KEY` / `SAAS_PAYMENT_TOKEN` ở phía máy chủ hoặc secret store; không ghi khóa thật vào theme.
