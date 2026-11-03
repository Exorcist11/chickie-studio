# Đặc Tả Tính Năng: Ghi Nhận Tiền Cọc & Thanh Toán Trên CRM

| Thuộc tính | Giá trị |
|---|---|
| **ID** | `PAY-001` |
| **Tên tính năng** | Ghi nhận tiền cọc & thanh toán tiền thuê bằng Tiền mặt / Chuyển khoản trên CRM |
| **Module** | PAY (Payment & Deposit) |
| **Phạm vi** | CRM, SERVER |
| **Ưu tiên** | P1 - Vận hành cốt lõi |
| **Trạng thái** | ✅ DONE |
| **Người phụ trách** | Fullstack Dev & Tech Lead |
| **Ngày bắt đầu** | 2026-10-25 |
| **Ngày hoàn thành** | 2026-11-01 |
| **Phụ thuộc** | `BOK-003`, `BOK-004` |

---

## Mục Lục
1. [Mục Tiêu và Giá Trị Mang Lại](#1-mục-tiêu-và-giá-trị-mang-lại)
2. [Người Dùng Liên Quan](#2-người-dùng-liên-quan)
3. [Luồng Nghiệp Vụ Chính (Happy Path)](#3-luồng-nghiệp-vụ-chính-happy-path)
4. [Luồng Ngoại Lệ và Trường Hợp Biên](#4-luồng-ngoại-lệ-và-trường-hợp-biên)
5. [Quy Tắc Nghiệp Vụ (Business Rules)](#5-quy-tắc-nghiệp-vụ-business-rules)
6. [Giao Diện & Đa Ngôn Ngữ (UI & i18n)](#6-giao-diện--đa-ngôn-ngữ-ui--i18n)
7. [Đặc Tả API Backend](#7-đặc-tả-api-backend)
8. [Thay Đổi Cơ Sở Dữ Liệu](#8-thay-đổi-cơ-sở-dữ-liệu)
9. [Tiêu Chí Nghiệm Thu (Acceptance Criteria)](#9-tiêu-chí-nghiệm-thu-acceptance-criteria)
10. [Kế Hoạch Kiểm Thử & Kết Quả Thực Tế](#10-kế-hoạch-kiểm-thử--kết-quả-thực-tế)
11. [Checklist Hoàn Thành (Definition of Done)](#11-checklist-hoàn-thành-definition-of-done)

---

## 1. Mục Tiêu và Giá Trị Mang Lại
- **Chính xác hóa quản lý tài chính tiệm thuê đồ**: Tách bạch rõ ràng giữa hai dòng tiền: **Tiền thuê đồ** (Doanh thu thực tế) và **Tiền cọc** (Tiền ký quỹ của khách, sẽ hoàn trả khi trả đồ nguyên vẹn).
- **Loại bỏ tình trạng sót tiền / lệch sổ**: Nhân viên ghi nhận ngay lập tức khi nhận tiền mặt tại quầy hoặc nhận thông báo biến động số dư ngân hàng qua App/SMS; hệ thống lưu vết mã giao dịch ngân hàng (`bank_transaction_id`) để đối soát cuối ngày.
- **Tự động chuyển trạng thái đơn hàng**: Khi nhân viên xác nhận đã thu đủ tiền cọc, đơn tự động nhảy từ `PENDING` $\rightarrow$ `DEPOSITED`, đồng thời vô hiệu hóa hạn giữ chỗ tạm thời (`BOK-007`).

---

## 2. Người Dùng Liên Quan
- [x] **Nhân viên thu ngân / Lễ tân**: Thao tác lập phiếu thu tiền mặt hoặc xác nhận chuyển khoản cho khách, xuất hóa đơn / biên lai điện tử.
- [x] **Admin (Chủ cửa hàng)**: Đối chiếu doanh thu và dòng tiền cọc theo ca làm việc, duyệt hủy các phiếu thu do nhân viên nhập sai số tiền.

---

## 3. Luồng Nghiệp Vụ Chính (Happy Path)

### 3.1. Luồng Thu Tiền Cọc & Tiền Thuê Trên CRM
1. Khách hàng tới tiệm lấy đồ hoặc chuyển khoản cọc qua VietQR.
2. Nhân viên mở chi tiết đơn hàng trên CRM (`/orders/{id}`).
3. Khối `Thanh Toán & Cọc` hiển thị tóm tắt tài chính:
   - Tổng tiền thuê, Đã thu, Còn lại, Trạng thái (Chưa thu / Thu một phần / Đã thu đủ 100%).
   - Tổng tiền cọc giữ đồ, Đã thu, Còn lại, Trạng thái.
   - Lịch sử các phiếu thu đã lập (mã phiếu, hình thức, số tiền, người thu, ngày giờ).
4. Nhân viên bấm **"Thu tiền cọc"** hoặc **"Thu tiền thuê"**:
   - Modal lập phiếu thu hiển thị.
   - Hệ thống tự gợi ý số tiền còn thiếu (cho phép sửa nhỏ hơn nếu khách trả góp/cọc trước một phần).
   - Chọn hình thức: `Tiền mặt` hoặc `Chuyển khoản`.
   - Nếu chọn `Chuyển khoản`: Nhập mã tham chiếu ngân hàng / sao kê (`bank_transaction_id`).
   - Nhập ghi chú (nếu có).
5. Nhân viên bấm **"Xác nhận ghi nhận"**:
   - Backend sinh mã phiếu duy nhất dạng `PAY-yyyyMMdd-XXXX`.
   - Lưu bản ghi thanh toán vào bảng `payments`.
   - Cập nhật số tiền lũy kế đã thanh toán của đơn hàng.
   - Nếu tổng tiền cọc hợp lệ $\ge$ `total_deposit_price`: Đơn hàng tự động đổi sang trạng thái `DEPOSITED` (Đã đặt cọc) nếu đang ở `PENDING` hoặc `CONFIRMED`.
   - Xóa bỏ hạn giữ đồ tạm thời (`hold_expires_at = null`).
   - Ghi nhật ký vào `booking_status_histories`.
   - Gửi email thông báo "Xác nhận nhận tiền cọc" (`SET-003`) cho khách hàng.

### 3.2. Luồng Hủy Phiếu Thu (Void Payment)
1. Chỉ người dùng có vai trò `ROLE_ADMIN` mới có quyền hủy phiếu thu.
2. Nút "Hủy phiếu" chỉ hiển thị với các phiếu có trạng thái `SUCCESS` và đơn hàng **chưa bàn giao đồ** (`status NOT IN ('DELIVERED', 'RETURNED', 'COMPLETED')`).
3. Khi bấm "Hủy phiếu", Admin bắt buộc phải nhập lý do hủy (tối thiểu 5 ký tự).
4. Backend cập nhật trạng thái phiếu sang `VOID`, ghi nhận `voided_by`, `void_reason`, `voided_at`.
5. Tính toán lại tổng tiền cọc và tiền thuê thực tế:
   - Nếu sau khi hủy, tổng tiền cọc hợp lệ < `total_deposit_price` và đơn đang ở `DEPOSITED`, hệ thống tự động đưa đơn hàng trở về trạng thái `CONFIRMED` và ghi nhật ký kiểm toán.

---

## 4. Luồng Ngoại Lệ và Trường Hợp Biên
- **E01 - Số tiền thu vượt quá số dư cần thu**: Backend từ chối với lỗi `400 BAD_REQUEST`, mã lỗi `PAYMENT_AMOUNT_EXCEEDS_REMAINING`.
- **E02 - Thu tiền cho đơn hàng đã hủy / hoàn tất**: Hệ thống khóa nút thu tiền và chặn ở tầng API với lỗi `400 BAD_REQUEST` (`BOOKING_TERMINAL_STATE`).
- **E03 - Nhân viên thường cố gắng hủy phiếu**: Backend trả về `403 FORBIDDEN` (`ADMIN_ROLE_REQUIRED`).
- **E04 - Hủy phiếu thu khi đồ đã giao cho khách**: Backend chặn với lỗi `400 BAD_REQUEST` (`PAYMENT_CANNOT_VOID_AFTER_DELIVERY`).
- **E05 - Trùng mã giao dịch thanh toán**: Cơ chế sinh mã tự động thử lại tối đa 3 lần đảm bảo không xung đột khóa duy nhất.

---

## 5. Quy Tắc Nghiệp Vụ (Business Rules)
- **BR-01**: Mã phiếu thu tự động sinh theo quy chuẩn `PAY-yyyyMMdd-XXXX` (trong đó `XXXX` là 4 ký tự ngẫu nhiên chữ hoa và số).
- **BR-02**: Mọi giao dịch tiền mặt và chuyển khoản hợp lệ đều có trạng thái ban đầu là `SUCCESS`.
- **BR-03**: Không cho phép xóa cứng bản ghi `payments`. Chỉ cho phép chuyển trạng thái `VOID` để bảo toàn tính toàn vẹn sổ sách kiểm toán (Audit Trail).
- **BR-04**: Quyền Hủy phiếu (`VOID`) chỉ dành riêng cho tài khoản có quyền `ROLE_ADMIN`.
- **BR-05**: Khi tiền cọc hợp lệ tích lũy đạt 100% `total_deposit_price`, trạng thái đơn hàng tự động chuyển sang `DEPOSITED`. Hạn giữ đồ tạm thời (`hold_expires_at`) được xóa bỏ.
- **BR-06**: Không cho phép hủy phiếu thu khi đơn hàng đã chuyển sang các trạng thái vận hành: `DELIVERED`, `RETURNED`, `COMPLETED`.
- **BR-07**: Khi phiếu thu cọc bị hủy dẫn đến tổng cọc không còn đủ 100%, nếu đơn đang ở `DEPOSITED`, hệ thống phải tự động lùi trạng thái đơn về `CONFIRMED` và ghi log audit trail.
- **BR-08**: Gửi email xác nhận đặt cọc thành công (`deposit-received.html`) đến hòm thư khách hàng khi cọc được thu đủ.

---

## 6. Giao Diện & Đa Ngôn Ngữ (UI & i18n)
- 100% không dùng inline CSS (`style={{ ... }}`), sử dụng SCSS Modules và Tailwind CSS.
- Đầy đủ bản dịch trong cả `crm/src/i18n/locales/vi.json` và `en.json` dưới namespace `payments`.
- Tái sử dụng `Modal`, `Button`, `CurrencyField`, `Input`, `TextArea`, `StatusBadge`, `Spinner`.

---

## 7. Đặc Tả API Backend

### 7.1. Lập phiếu thu tiền
- **Method**: `POST`
- **Path**: `/api/admin/payments/collect`
- **Phân quyền**: `ROLE_ADMIN`, `ROLE_STAFF`
- **Request Body**:
```json
{
  "bookingId": 101,
  "transactionType": "DEPOSIT",
  "paymentMethod": "BANK_TRANSFER",
  "amount": 1000000,
  "bankTransactionId": "FT2630018902",
  "note": "Khách chuyển cọc qua VietQR"
}
```

### 7.2. Lấy tóm tắt thanh toán theo đơn
- **Method**: `GET`
- **Path**: `/api/admin/payments/booking/{bookingId}`
- **Phân quyền**: `ROLE_ADMIN`, `ROLE_STAFF`

### 7.3. Hủy phiếu thu
- **Method**: `POST`
- **Path**: `/api/admin/payments/{paymentId}/void`
- **Phân quyền**: `ROLE_ADMIN`
- **Request Body**:
```json
{
  "reason": "Khách chuyển thừa tiền nhập lại phiếu mới"
}
```

---

## 8. Thay Đổi Cơ Sở Dữ Liệu
Tạo bảng `payments` thông qua Flyway migration:
`server/src/main/resources/db/migration/V15__create_payments_table.sql`

```sql
CREATE TABLE `payments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `payment_code` VARCHAR(50) NOT NULL UNIQUE,
    `booking_id` BIGINT NOT NULL,
    `transaction_type` VARCHAR(30) NOT NULL,
    `payment_method` VARCHAR(30) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
    `bank_transaction_id` VARCHAR(100) NULL,
    `note` TEXT NULL,
    `created_by` VARCHAR(50) NOT NULL,
    `voided_by` VARCHAR(50) NULL,
    `void_reason` VARCHAR(255) NULL,
    `voided_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`),
    INDEX `idx_payments_booking` (`booking_id`),
    INDEX `idx_payments_code` (`payment_code`),
    INDEX `idx_payments_type_status` (`transaction_type`, `status`),
    INDEX `idx_payments_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 9. Tiêu Chí Nghiệm Thu (Acceptance Criteria)
- [x] Thu đủ tiền cọc tự động chuyển đơn sang `DEPOSITED`, xóa hạn giữ đồ tạm thời.
- [x] Nhân viên không thể tự ý hủy phiếu thu (403 FORBIDDEN).
- [x] Admin hủy phiếu thu thành công kèm lý do, đơn tự động hoàn về `CONFIRMED` nếu thiếu cọc.
- [x] Không cho phép thu số tiền âm hoặc lớn hơn số dư còn thiếu.
- [x] Không cho phép hủy phiếu khi đơn hàng đã bàn giao đồ (`DELIVERED`, `RETURNED`, `COMPLETED`).
- [x] Gửi email xác nhận đặt cọc thành công tự động.

---

## 10. Kế Hoạch Kiểm Thử & Kết Quả Thực Tế
- **Backend Test (Spring Boot 3 + JUnit 5 + MockMvc)**:
  - `PaymentServiceTest`: 19 unit test bao phủ toàn bộ luồng thu tiền, void, tính lũy kế, chuyển trạng thái đơn hàng, hoàn trạng thái, ngoại lệ.
  - `AdminPaymentControllerTest`: 7 MockMvc test bao phủ các endpoint `/collect`, `/booking/{id}`, `/{id}/void`, phân quyền RBAC và validation.
  - **Kết quả**: 354/354 test pass 100%, JaCoCo code coverage $\ge 80\%$.
- **Frontend Test (Vitest + React Testing Library)**:
  - `payment.service.test.ts`: 3 tests pass 100%.
  - `usePayment.test.tsx`: 3 tests pass 100% (đạt 100% coverage hook & query keys).
  - `CollectPaymentModal.test.tsx`: 7 tests pass 100%.
  - `VoidPaymentModal.test.tsx`: 6 tests pass 100%.
  - `PaymentSummarySection.test.tsx`: 7 tests pass 100%.
  - `BookingDetailModal.test.tsx`: 6 tests pass 100%.
  - **Kết quả**: 32/32 tests chuyên biệt module Payment pass 100%, 406/406 toàn bộ CRM unit tests pass 100%.
- **Playwright E2E UI Test**:
  - `e2e/payment.spec.ts`: 3 kịch bản kiểm thử toàn trình:
    1. Đăng nhập CRM, mở chi tiết đơn, thu cọc bằng Chuyển khoản VietQR, kiểm tra tự động nhảy trạng thái `DEPOSITED` và thẻ thanh toán.
    2. Admin thực hiện Hủy phiếu thu (Void Payment) với lý do $\ge 5$ ký tự, kiểm tra trạng thái phiếu chuyển sang `VOID` (Đã hủy) và tính toán lại tiền thiếu.
    3. Phân quyền RBAC: Đăng nhập tài khoản `ROLE_STAFF`, nút "Hủy phiếu" hoàn toàn không hiển thị.
  - **Kết quả**: 3/3 test cases trong `payment.spec.ts` pass 100%, 12/12 E2E tests toàn dự án CRM pass 100%.

---

## 11. Checklist Hoàn Thành (Definition of Done)
- [x] Soạn thảo và phê duyệt tài liệu đặc tả `PAY-001`.
- [x] Flyway migration `V15__create_payments_table.sql` tạo bảng `payments`.
- [x] Backend Core: Enums, Entity, DTOs, Mapper, Repositories.
- [x] Backend Service: `PaymentService` & `PaymentServiceImpl` hỗ trợ thu tiền, hủy phiếu, tự động cập nhật trạng thái đơn, gửi email xác nhận.
- [x] Backend Controller: `AdminPaymentController` với phân quyền RBAC `ROLE_ADMIN` & `ROLE_STAFF`.
- [x] Frontend Types & Services: `payment.ts`, `payment.service.ts`, TanStack Query hooks.
- [x] Frontend UI Components: `CollectPaymentModal`, `VoidPaymentModal`, `PaymentSummarySection`.
- [x] Đa ngôn ngữ: Đầy đủ nhãn và thông báo trong `vi.json` và `en.json`.
- [x] Tích hợp hoàn chỉnh vào `BookingDetailModal`.
- [x] Zero inline CSS: 100% CSS Modules / Tailwind.
- [x] Unit/Integration test đạt coverage $\ge 80\%$.
- [x] Playwright E2E UI test pass 100%.
- [x] Cập nhật `docs/features/payment/README.md`, `docs/FEATURES.md` và `CHANGELOG.md`.
