# HoanMySoft — bản lưu GitHub đã làm sạch

Bản sao theme Blogger của HoanMySoft (phần mềm quản lý phòng khám nha khoa), đã làm sạch bí mật để lưu trữ mã nguồn an toàn. Chuẩn bị ngày 13/12/2026.

## Nguồn

- File gốc anh Phi gửi 12/12/2026: `pasted-text_0_73rc.txt` (1.498.324 byte, SHA256 `85f09d7ade1e9ab7c8d298c6de000a4da25f23bdb858c6e02d026652a2a50764`).
- Bản mới nhất dùng để tạo bản sạch: `theme-hoanmysoft-mo-index-bai-viet.xml` (1.498.451 byte, sửa 12/12/2026 16:11 giờ Việt Nam, SHA256 `f4aa75c767eb6c7eb3c9bb75a8f744b57126d72c127f11240882d0e6ac1d2225`). Bản này khác file gốc đúng 4 dòng ở phần head: mở index cho bài viết/trang tĩnh, title theo bài, canonical và og:url theo từng trang. Bản sửa này chưa được áp lên hoanmysoft.com tại thời điểm chuẩn bị.

## File trong thư mục

- `theme-hoanmysoft-sanitized.xml` — theme đã làm sạch (1.498.435 byte, SHA256 `1bff375ed8b8343ce2a3084b88a90d8747533428625c76fb95128b3d1e4e8b5e`), XML parse được.
- `README.md` — file này.
- `.gitignore` — chặn commit khóa thật và file nhạy cảm.

## Đã làm sạch gì

- 1 khóa Firebase Web API key trong `firebaseConfig` (dòng 2446) đã thay bằng `__REPLACE_WITH_SECRET__`.
- `IMGBB_API_KEY` trong code vốn đã để trống, kèm ghi chú khóa cũ đã lộ cần tạo khóa mới — không có giá trị để làm sạch.
- Không phát hiện mật khẩu/token/secret gán cứng nào khác có giá trị. Không phát hiện dữ liệu bệnh nhân (tên/số điện thoại bệnh nhân) trong code; 12 số điện thoại dạng di động Việt Nam xuất hiện trong giao diện là số liên hệ hiển thị công khai của phòng khám.
- Lưu ý: `projectId`, `authDomain`, `storageBucket`, `messagingSenderId`, `appId` của Firebase vẫn còn trong bản sạch vì là định danh cấu hình phía trình duyệt, không phải khóa bí mật. Bảo mật thật nằm ở Firebase Security Rules và phân quyền — cần kiểm toán riêng trước khi bán cho phòng khám ngoài.

## Cảnh báo bắt buộc

- TUYỆT ĐỐI không commit khóa thật, mật khẩu, token hay file `.env` vào GitHub, kể cả repo riêng. Khóa từng nằm trong template phía trình duyệt phải coi như đã lộ và xoay khóa mới.
- Không đặt khóa mới trở lại theme/JavaScript phía trình duyệt. Khóa cần giữ ở phía máy chủ (backend/secret store).
- Repo chứa code phần mềm quản lý dữ liệu khám chữa bệnh: giữ repo ở chế độ riêng tư, bật xác thực hai lớp cho tài khoản GitHub.

## Cách khôi phục

1. Lấy `theme-hoanmysoft-sanitized.xml`, thay `__REPLACE_WITH_SECRET__` bằng cấu hình Firebase của môi trường đích (lấy từ Firebase Console, không lấy từ bản cũ đã lộ nếu đã xoay khóa).
2. Sao lưu theme hiện tại trên Blogger trước khi thay.
3. Dán theme vào Blogger (Chủ đề → Tùy chỉnh → Chỉnh sửa HTML) hoặc khôi phục từ file, rồi kiểm tra trang chủ và một bài viết.
4. Kiểm tra đăng nhập, bệnh án, lịch hẹn, labo và phân quyền chi nhánh trên dữ liệu thử trước khi dùng thật.
