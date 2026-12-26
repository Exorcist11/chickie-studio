# ADR 0003: Cấu Hình Shop Lưu Trong Cơ Sở Dữ Liệu, Khóa Bí Mật Lưu Trong Biến Môi Trường

- **Trạng thái**: Đề xuất (`Proposed`)
- **Ngày**: 2026-12-26
- **Tác giả**: Fullstack Dev

## 1. Bối Cảnh (Context)
Hotline, địa chỉ, tỉ lệ cọc và tài khoản ngân hàng từng nằm rải rác trong mã nguồn Client với các giá trị khác nhau, trong đó có tài khoản ngân hàng mẫu. Khách có thể chuyển nhầm tiền.

## 2. Quyết Định (Decision)
- Thông tin shop muốn tự sửa được (liên hệ, tỉ lệ cọc, ngày đệm, tài khoản nhận tiền) lưu trong bảng `system_settings`, chỉ ADMIN sửa trên CRM.
- Khóa bí mật (VNPay, email, JWT, cơ sở dữ liệu) chỉ đọc từ biến môi trường.
- Chưa cấu hình tài khoản nhận tiền hoặc VNPay thì website ẩn phương thức đó, không hiển thị dữ liệu mẫu.

## 3. Hệ Quả (Consequences)
- **Tích cực**: Một nguồn dữ liệu cho website, email và CRM; đổi thông tin không cần triển khai lại.
- **Tiêu cực / Đánh đổi**: Phải nhập cấu hình thật trước khi nhận cọc qua chuyển khoản.
