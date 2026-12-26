# Đặc Tả Tính Năng: Tra Cứu Đơn Thuê Bằng Mã Đơn & Số Điện Thoại Trên Client

| Thuộc tính | Giá trị |
|---|---|
| **ID** | `BOK-005` |
| **Tên tính năng** | Tra cứu trạng thái đơn thuê trực tuyến bằng Mã đơn và Số điện thoại |
| **Module** | BOK (Booking) |
| **Phạm vi** | CLIENT, SERVER |
| **Ưu tiên** | P0 - MVP |
| **Trạng thái** | ✅ DONE |
| **Người phụ trách** | Fullstack Dev |
| **Ngày bắt đầu** | 2026-10-25 |
| **Ngày hoàn thành** | 2026-12-26 |
| **Phụ thuộc** | `BOK-001`, `BOK-003` |

---

## 1. Mục Tiêu và Giá Trị Mang Lại
Cho phép khách hàng vãng lai (không cần đăng nhập tài khoản) tự tra cứu tình trạng đơn thuê của mình bất kỳ lúc nào: xem đơn đã được duyệt chưa, tiệm đã nhận được tiền cọc chưa, ngày giờ cần đến lấy váy và hướng dẫn trả đồ. Giảm thiểu 80% tin nhắn hỏi han thủ công. Khách hàng nhận được đường link tra cứu nhanh đính kèm trực tiếp trong Email xác nhận đặt lịch (`SET-003`).

## 2. Người Dùng Liên Quan
- [x] **Khách hàng**: Tự kiểm tra tiến độ đơn, lấy thông tin tài khoản chuyển khoản cọc nếu lỡ quên qua web hoặc link từ email.

## 3. Luồng Chính (Happy Path)
1. Khách hàng truy cập vào trang `/tra-cuu-don` trên website Chickie Studio (hoặc click vào link từ Email xác nhận đặt đơn `https://chickiestudio.vn/tra-cuu-don?code=...&phone=...`).
2. Nhập Mã đơn (ví dụ: `BK20261105-012`) và Số điện thoại đã dùng để đặt đồ (tự động điền nếu truy cập từ link email).
3. Nhấn "Tra cứu đơn hàng".
4. Client gọi `POST /api/public/bookings/tracking` với `bookingCode` và `phone`.
5. Server kiểm tra cặp `(booking_code, phone)` trong DB:
   - Nếu khớp: trả về toàn bộ chi tiết đơn và tiến trình trạng thái.
6. Client hiển thị giao diện kết quả:
   - Thanh tiến trình trạng thái (Timeline Steps: Chờ duyệt $\rightarrow$ Đã cọc $\rightarrow$ Đang thuê $\rightarrow$ Đã trả $\rightarrow$ Hoàn tất).
   - Thẻ hiển thị các trang phục đã đặt (ảnh, tên váy, size, ngày nhận, ngày trả).
   - Trạng thái tiền cọc (Đã thu cọc / Chưa nhận cọc - kèm mã QR VietQR chuyển khoản nếu chưa cọc).
   - Nút liên hệ nhanh (Zalo, Hotline).

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Khách hàng
    participant Client as Next.js Web
    participant API as Booking Tracking API
    participant DB as MySQL DB

    Customer->>Client: Nhập Mã đơn & Số điện thoại -> Bấm Tra cứu
    Client->>API: POST /api/public/bookings/tracking
    API->>DB: SELECT * FROM bookings WHERE booking_code = ? AND customer.phone = ?
    DB-->>API: Trả về Booking Entity
    API-->>Client: 200 OK (TrackingDetailResponse)
    Client-->>Customer: Hiển thị chi tiết đơn + Thanh tiến trình trực quan
```

## 4. Luồng Ngoại Lệ và Trường Hợp Biên
- **Sai mã đơn hoặc SĐT**: Server trả về `404 Not Found` với thông báo "Không tìm thấy đơn đặt thuê phù hợp. Vui lòng kiểm tra lại mã đơn và số điện thoại".
- **Khách không nhớ mã đơn**: Gợi ý khách liên hệ hotline hoặc nhắn qua Zalo với nút bấm một chạm.

## 5. Quy Tắc Nghiệp Vụ
- **BR-01**: Bắt buộc phải cung cấp đúng cả Mã đơn và Số điện thoại mới cho phép xem chi tiết (bảo mật thông tin khách hàng, tránh người ngoài tra cứu bừa bãi).
- **BR-02**: Không hiển thị thông tin nhạy cảm của nhân viên quản trị trong kết quả tra cứu.

## 6. Giao Diện & Đa Ngôn Ngữ (UI & i18n)
- **Màn hình**: Trang tìm kiếm đơn giản, kết quả hiển thị thẻ Card bo tròn phong cách hiện đại, thanh tiến trình màu sắc tương thích thiết bị di động.
- **Component dùng chung**: `FormField`, `Button`, `TimelineSteps`, `Badge`.
- **Keys i18n (`vi.json` / `en.json`)**:
```json
{
  "tracking": {
    "title": "Tra Cứu Đơn Thuê Đồ",
    "bookingCodeLabel": "Mã đơn thuê (Ví dụ: BK20261105-001)",
    "phoneLabel": "Số điện thoại đặt đồ",
    "searchButton": "Tra Cứu Ngay",
    "notFound": "Không tìm thấy đơn hàng. Vui lòng kiểm tra lại thông tin.",
    "depositStatusPending": "Chưa nhận cọc - Vui lòng chuyển khoản giữ đồ",
    "depositStatusPaid": "Đã nhận tiền cọc thành công",
    "contactShop": "Cần hỗ trợ? Nhắn Zalo ngay"
  }
}
```

## 7. Đặc Tả API
| Method | Endpoint | Quyền truy cập | Request Body | Response Body | Mã lỗi |
|---|---|---|---|---|---|
| `POST` | `/api/public/bookings/tracking` | Public | `{"bookingCode": "...", "phone": "..."}` | `ApiResponse<BookingResponse>` | 400, 404 |

## 8. Thay Đổi Cơ Sở Dữ Liệu
- Đánh chỉ mục kép phục vụ tra cứu nhanh:
```sql
ALTER TABLE `bookings` ADD INDEX `idx_bookings_tracking` (`booking_code`, `customer_phone`);
```

## 9. Tiêu Chí Nghiệm Thu (Acceptance Criteria)
- [x] **Kịch bản 1 - Tra cứu đúng thông tin**:
  - **Given**: Đơn `BK20261105-001` thuộc về số điện thoại `0987654321`.
  - **When**: Nhập đúng mã và SĐT rồi nhấn tra cứu.
  - **Then**: Hiển thị chính xác tên váy, ngày thuê và trạng thái hiện tại.
- [x] **Kịch bản 2 - Sai số điện thoại**:
  - **Given**: Đơn có thật nhưng nhập sai số điện thoại.
  - **When**: Nhấn tra cứu.
  - **Then**: Hệ thống báo 404 không tìm thấy, không làm lộ thông tin đơn hàng.

## 10. Kế Hoạch Test
- **Unit Test**: Test BookingService tìm kiếm theo mã đơn và SĐT (19/19 tests pass, 100%).
- **WebMvcTest**: Test Controller POST `/api/public/bookings/tracking` (8/8 tests pass, 100%).
- **UI Test**: Test form tra cứu, loading skeleton và hiển thị timeline kết quả trên Client.
- **Mục tiêu Coverage**: $\ge 80\%$ (Server hiện đạt $>90\%$).

## 11. Checklist Hoàn Thành (Definition of Done)
- [x] Bảo mật thông tin đơn hàng khách vãng lai (BR-01, BR-02 ẩn danh changedBy nhân viên).
- [x] Timeline hiển thị trực quan trên màn hình nhỏ (Client UI: Stepper 6 bước responsive dọc/ngang).
- [x] i18n đầy đủ cho cả `vi.json` và `en.json` (Client UI).
- [x] Backend Test coverage $\ge 80\%$ (193/193 server tests pass).
- [x] Frontend Test coverage $\ge 80\%$ (94.36% Stmts, 83.31% Branches, 268/268 vitest pass, 4/4 Playwright E2E pass).
- [x] Cập nhật `docs/FEATURES.md` và `docs/CHANGELOG.md`.

## 12. Nhật Ký Thực Hiện
| Ngày | Người thực hiện | Nội dung thay đổi | Trạng thái mới |
|---|---|---|---|
| 2026-10-25 | Fullstack Dev | Hoàn thành toàn diện Frontend Client Next.js: trang `/tra-cuu-don`, Stepper 6 bước responsive, VietQR động cọc, Zod schema validation, touch target $\ge 44px$, i18n VI/EN, 100% pass E2E & Vitest coverage $\ge 80\%$ | ✅ DONE |
| 2026-10-25 | Fullstack Dev | Hoàn thành toàn diện Backend API: Flyway V11 migration tạo index kép, DTO `BookingTrackingRequest`, logic chuẩn hóa đối soát SĐT `isPhoneMatching`, cơ chế bảo mật BR-01/BR-02 làm sạch thông tin nhân viên trong timeline, endpoint `POST /api/public/bookings/tracking`, 193/193 tests pass 100% | 🚧 IN_PROGRESS |
| 2026-10-24 | Tech Lead | Soạn thảo tài liệu đặc tả ban đầu | 📝 SPEC |
- **2026-12-26** (REOPENED → DONE): Trang tra cứu hiển thị VietQR theo cấu hình shop và biên bản giao nhận.
