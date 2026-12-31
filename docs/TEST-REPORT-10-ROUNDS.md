# Báo cáo 10 vòng kiểm thử — Hoàn Mỹ CRM

Ngày chạy: 24/12/2026  
Môi trường: Node 22, Playwright Chromium, máy chủ local `server.js` cổng 4173  
Dữ liệu: bản demo offline, không kết nối Firebase vận hành

Kết quả cuối (vòng 10): **11/11 unit+static pass, secret scan sạch, 11/11 Playwright pass.**

## Vòng 1 — Build, cú pháp, phân tích tĩnh, quét bí mật

Chạy: `npm test`, `npm run scan:secrets`, kiểm tra `theme-hoanmysoft-sanitized.xml` còn trong repo.

- Không có API key dạng `AIza…`, private key, hay GitHub token trong mã ứng dụng.
- Client không chứa PIN/mật khẩu demo dạng chữ.
- Theme XML gốc được giữ nguyên.

Phát hiện: không có lỗi cú pháp sau khi tách module ES.

## Vòng 2 — Đăng nhập, phiên, phân quyền, cách ly chi nhánh

- PIN sai bị từ chối.
- Admin `DEMO` vào được tổng quan.
- Lễ tân Quận 1 chỉ thấy bệnh nhân Quận 1, không thấy Thủ Đức hay phòng khám khác.
- Lễ tân Quận 1 không xem được doanh thu.
- Cổng điều hành không hiện trên UI; chỉ mở bằng `/#saas`.

## Vòng 3 — Hồ sơ, bệnh án, sơ đồ răng

- Tạo hồ sơ mới, tìm theo tên, mở bệnh án điện tử.
- Đánh dấu răng FDI trên sơ đồ.
- Sửa/khám tiếp đi qua lớp store có kiểm tra phiên bản (chống ghi đè đồng thời).

## Vòng 4 — Lịch hẹn, tái khám, nhắc lịch

- Tab lịch hiện khách hẹn trong ngày.
- Có nút Zalo / SMS / chép tin ở phân hệ nhắc hẹn.
- Trạng thái hẹn chỉ chuyển theo luồng hợp lệ (`confirmed` → `arrived`, không nhảy tùy tiện).

## Vòng 5 — Thu tiền, công nợ, sổ quỹ, biên tài chính

- Thu vượt công nợ bị chặn.
- Số tiền âm bị chặn với thông báo “không được âm”.
- Số tiền vượt trần bị chặn.
- Giảm giá không được lớn hơn tổng dịch vụ; thành tiền/công nợ tính lại từ đơn giá × số lượng.

## Vòng 6 — Labo, kho, chấm công

- Phiếu labo tự lấy giá xưởng: zirconia 900.000 × 2 = 1.800.000.
- Xuất kho 1 đơn vị cập nhật tồn.
- Chấm ra cho lễ tân đã chấm vào thành công.
- Xuất quá tồn bị store từ chối.

## Vòng 7 — Bảo mật

- Tên bệnh nhân `<img src=x onerror=alert(1)>` được escape, không tạo thẻ HTML, không bật alert.
- Header CSP `default-src 'self'`, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
- `safeJsonParse` chặn khóa `__proto__` / `constructor`.
- Không có chữ “Quản trị SAAS” trên giao diện.
- Không hardcode PIN trong `js/` hay `index.html`.

## Vòng 8 — Mobile 390×844

Phát hiện và đã sửa:

1. Header bị tràn ngang 60px vì cụm chi nhánh + Thoát → thu gọn chip, khóa overflow.
2. Bottom sheet không đóng được vì backdrop bị sheet che → thêm nút **Đóng**.
3. Sơ đồ răng bị chữ dịch vụ tràn ô → chỉ hiện chấm đánh dấu.
4. Logo đăng nhập lệch trái → căn giữa.

Sau sửa: bottom nav hiện, nút ≥ 44px, không tràn ngang, mở hồ sơ bằng sheet.

## Vòng 9 — Desktop 1440×900 và 1280×800

- Thanh trái + vùng chính + panel phải cùng một màn hình.
- Chọn bệnh nhân hiện bệnh án, công nợ và nút Thu tiền / Khám tiếp bên phải.
- Nhãn thanh trái bị xuống dòng → nới rail và rút nhãn “Nhắc hẹn”.

## Sau review — lỗi được sửa trước khi merge

- Sửa hồ sơ nhiều dịch vụ không còn xóa các dịch vụ còn lại.
- Tạo hồ sơ khi đang chọn chi nhánh Thủ Đức lưu đúng chi nhánh đó.
- Trên điện thoại, chọn vật tư mở sheet Xuất 1 / Nhập 1.
- Thu tiền khi Khám tiếp ghi thêm phiếu thu.
- Bộ lọc lịch hẹn dùng ngày địa phương, không dùng ngày UTC.

## Vòng 10 — Hồi quy sau khi sửa

Chạy lại toàn bộ unit, secret scan và Playwright sau các bản vá vòng 8–9.

- `npm test`: 11/11 pass
- `npm run scan:secrets`: sạch
- `npx playwright test`: 11/11 pass

## Ảnh giao diện

Ảnh chụp Playwright lưu tại artifact của phiên làm việc:

- Mobile: `mobile_login_v3.png`, `mobile_dashboard_v3.png`, `mobile_patient_emr_v3.png`, `mobile_appointments_v3.png`, `mobile_billing_v3.png`
- Desktop: `desktop_dashboard_v3.png`, `desktop_patient_emr_billing_v3.png`, `desktop_appointments_v3.png`, `desktop_cashbook_v3.png`, `desktop_labo_v3.png`
