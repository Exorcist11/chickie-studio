# Đặc Tả Tính Năng: Quy Trình Hoàn Trả Tiền Cọc Cho Khách Hàng

| Thuộc tính | Giá trị |
|---|---|
| **ID** | `PAY-002` |
| **Tên tính năng** | Quy trình kiểm tra đồ & Hoàn trả tiền cọc cho khách hàng (Deposit Refund Process) |
| **Module** | PAY (Payment & Deposit) |
| **Phạm vi** | CRM, SERVER |
| **Ưu tiên** | P1 - Vận hành cốt lõi |
| **Trạng thái** | ✅ DONE |
| **Người phụ trách** | Fullstack Dev & Tech Lead |
| **Ngày bắt đầu** | 2026-11-01 |
| **Ngày hoàn thành** | 2026-11-01 |
| **Phụ thuộc** | `PAY-001`, `BOK-003`, `BOK-004` |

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
10. [Kế Hoạch Kiểm Thử](#10-kế-hoạch-kiểm-thử)
11. [Checklist Hoàn Thành (Definition of Done)](#11-checklist-hoàn-thành-definition-of-done)

---

## 1. Mục Tiêu và Giá Trị Mang Lại
- **Chuẩn hóa quy trình hoàn cọc công bằng và minh bạch**: Đảm bảo khách hàng nhận lại tiền cọc nhanh chóng ngay sau khi nhân viên kiểm tra váy/máy ảnh trả về nguyên vẹn, tạo trải nghiệm uy tín và thiện cảm.
- **Tự động khấu trừ phụ phí hư hại hoặc trễ hạn**: Tự động tính toán số tiền cọc thực hoàn = `Tiền cọc đã nộp - Tổng phụ phí phạt - Tiền đã hoàn trước đó`, tránh việc nhân viên tính nhẩm sai sót gây thất thoát ngân quỹ của tiệm.
- **Khép kín vòng đời đơn hàng**: Sau khi hoàn tất thủ tục trả cọc, đơn chuyển sang trạng thái cuối cùng `COMPLETED`, giải phóng trách nhiệm dân sự của hai bên và đưa đồ vật lý trở lại kho sẵn sàng cho lượt thuê kế tiếp.

---

## 2. Người Dùng Liên Quan
- [x] **Khách hàng thuê đồ**: Nhận lại tiền cọc bằng tiền mặt tại chỗ hoặc qua số tài khoản ngân hàng đã cung cấp; nhận biên nhận hoàn cọc điện tử qua email.
- [x] **Nhân viên cửa hàng / Thu ngân**: Thực hiện thủ tục kiểm đếm trang phục, lập phiếu chi hoàn cọc và xác nhận chi tiền.
- [x] **Admin (Chủ shop)**: Kiểm soát dòng tiền xuất quỹ hoàn cọc hàng ngày, có quyền duyệt hủy (Void) phiếu chi hoàn cọc nếu có sai sót.

---

## 3. Luồng Nghiệp Vụ Chính (Happy Path)

### 3.1. Luồng Hoàn Cọc Khi Trả Đồ Tại Quầy
1. Khách hàng mang đồ đến trả tại tiệm, đơn chuyển sang trạng thái `RETURNED`.
2. Nhân viên kiểm tra trang phục: đồ không rách, không ố bẩn nặng, đầy đủ phụ kiện đi kèm.
3. Nhân viên bấm nút **"Hoàn trả tiền cọc"** trên màn hình chi tiết đơn `/orders/{id}` hoặc trong khối `PaymentSummarySection`.
4. Hệ thống mở popup `RefundDepositModal` với các thông số tự động:
   - Tổng cọc đã thu: `2.000.000 ₫`.
   - Tổng cọc đã hoàn trước đó: `0 ₫`.
   - Số dư cọc khả dụng: `2.000.000 ₫`.
   - Khấu trừ phụ phí (nếu có vết bẩn / trễ hạn): Nhập số tiền khấu trừ và lý do chi tiết.
   - **Số tiền thực hoàn cho khách**: Tự động tính = `Cọc khả dụng - Khấu trừ`.
   - Hình thức hoàn: Chọn `Tiền mặt tại quầy` hoặc `Chuyển khoản (VietQR / STK)`.
5. Nhân viên xác nhận chi tiền $\rightarrow$ Server ghi nhận bản ghi giao dịch `payments` loại `REFUND`.
6. Trạng thái đơn tự động đổi sang `COMPLETED`, lưu vết Audit Trail `booking_status_histories`.
7. Hệ thống tự động gửi email thông báo hoàn cọc thành công (`deposit-refunded.html`) cho khách hàng.

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Nhân viên quầy
    actor Customer as Khách hàng
    participant CRM as CRM Giao Diện
    participant API as Payment Controller API
    participant DB as MySQL DB
    participant Mail as Async Email Service

    Customer->>Staff: Trả đồ & cung cấp STK nhận lại cọc
    Staff->>CRM: Bấm "Hoàn trả tiền cọc"
    CRM->>API: GET /api/admin/payments/deposit-balance/105
    API-->>CRM: 200 OK (Cọc đã thu: 2tr, Đã hoàn: 0đ, Khả dụng: 2tr)
    Staff->>CRM: Chọn Chuyển khoản -> Nhập STK & Ngân hàng -> Bấm "Xác nhận hoàn cọc"
    CRM->>API: POST /api/admin/payments/refund
    API->>DB: INSERT INTO payments (type=REFUND, method=BANK_TRANSFER, amount=2000000, status=SUCCESS)
    API->>DB: UPDATE bookings SET status = 'COMPLETED'
    API->>DB: INSERT INTO booking_status_histories (action='DEPOSIT_REFUNDED')
    API->>Mail: Gửi email deposit-refunded.html
    DB-->>API: Thành công
    API-->>CRM: 200 OK (RefundPaymentResponse)
    CRM-->>Staff: Hiển thị thông báo "Hoàn cọc thành công" & cập nhật trạng thái COMPLETED
```

---

## 4. Luồng Ngoại Lệ và Trường Hợp Biên

| Tình huống ngoại lệ | Xử lý của hệ thống | Phản hồi giao diện |
|---|---|---|
| **Đơn chưa ở trạng thái RETURNED** | Khách chưa mang đồ về tiệm hoặc đơn vẫn đang `DELIVERED` / `DEPOSITED` | Nút "Hoàn trả cọc" bị vô hiệu hóa (disabled), API trả về `400 BOOKING_NOT_RETURNED` |
| **Có phát sinh khấu trừ hư hại nhẹ** | Khách làm dơ chân váy (khấu trừ giặt tẩy 150.000 ₫). Cọc ban đầu 1.000.000 ₫ | Nhân viên nhập khấu trừ 150.000 ₫, số tiền thực hoàn tự động giảm còn `850.000 ₫`. Ghi rõ lý do khấu trừ trong biên nhận |
| **Số tiền hoàn vượt quá số cọc khả dụng** | Nhân viên nhập số tiền hoàn lớn hơn số dư cọc chưa hoàn | Frontend chặn validation, API trả về `400 REFUND_AMOUNT_EXCEEDS_AVAILABLE` |
| **Số tiền hoàn $\le 0$** | Nhân viên nhập số tiền âm hoặc bằng 0 | Chặn ở frontend và backend (`REFUND_AMOUNT_MUST_BE_POSITIVE`) |
| **Thiếu thông tin khi chọn chuyển khoản** | Chọn `BANK_TRANSFER` nhưng bỏ trống STK hoặc Tên ngân hàng | Validation form báo đỏ các trường bắt buộc, không cho submit |

---

## 5. Quy Tắc Nghiệp Vụ (Business Rules)

- **BR-01 (Điều kiện tiên quyết trạng thái)**: Đơn hàng **bắt buộc** phải ở trạng thái `RETURNED` mới được phép thực hiện thủ tục hoàn cọc.
- **BR-02 (Công thức tính số cọc khả dụng)**:
  $$\text{NetAvailableRefund} = \sum \text{PaidDeposit} - \sum \text{PreviousRefunded}$$
  Số tiền hoàn (`refundAmount`) phải thỏa mãn: $0 < \text{refundAmount} \le \text{NetAvailableRefund}$.
- **BR-03 (Khấu trừ phụ phí linh hoạt)**: Cho phép nhập khoản khấu trừ (`deductionAmount` $\ge 0$) kèm lý do (`deductionReason`). Số tiền thực hoàn = $\text{NetAvailableRefund} - \text{deductionAmount}$.
- **BR-04 (Quy chuẩn mã phiếu chi)**: Phiếu chi sinh mã duy nhất: `REF-yyyyMMdd-XXXX` (hoặc `PAY-yyyyMMdd-XXXX` với `transaction_type = 'REFUND'`), trạng thái ban đầu là `SUCCESS`.
- **BR-05 (Lưu vết tài khoản ngân hàng)**: Nếu chọn `BANK_TRANSFER`, bắt buộc nhập: Tên ngân hàng, Số tài khoản, Tên chủ tài khoản. Lưu vết vào thông tin phiếu chi và hiển thị trên biên nhận.
- **BR-06 (Tự động chuyển trạng thái đơn hàng)**: Khi hoàn tất cọc thành công, đơn hàng tự động chuyển từ `RETURNED` $\rightarrow$ `COMPLETED`, lưu vết kiểm toán vào `booking_status_histories`.
- **BR-07 (Email thông báo khách hàng)**: Tự động gửi email `deposit-refunded.html` đến email khách hàng thông báo chi tiết số tiền hoàn, khấu trừ và hình thức nhận tiền.
- **BR-08 (Phân quyền & Kiểm soát Hủy)**:
  - Cả `ROLE_ADMIN` và `ROLE_STAFF` đều được lập phiếu hoàn cọc tại quầy.
  - **Chỉ `ROLE_ADMIN`** mới có quyền Hủy (`VOID`) phiếu hoàn cọc nếu có sai sót. Khi Void phiếu refund, nếu đơn đang `COMPLETED` sẽ tự động lùi về `RETURNED`.

---

## 6. Giao Diện & Đa Ngôn Ngữ (UI & i18n)

### 6.1. Thiết Kế Component CRM
- **`RefundDepositModal`**:
  - Khối tóm tắt:
    - Tiền cọc đã nộp: `2,000,000 ₫`
    - Khấu trừ hư tổn & trễ hạn: `- 200,000 ₫` (nhập số tiền & lý do)
    - **Số tiền thực hoàn cho khách**: `1,800,000 ₫` (màu xanh lục bảo `text-emerald-600` nổi bật)
  - Chọn phương thức hoàn tiền:
    - [x] Tiền mặt tại quầy
    - [x] Chuyển khoản (nhập Ngân hàng, Số tài khoản, Tên chủ tài khoản, Mã giao dịch ngân hàng)
  - Ghi chú nội bộ
  - Nút: "Hủy" và "Xác nhận hoàn cọc & Đóng đơn"
- **Tích hợp vào `BookingDetailModal`**: Khi đơn đang `RETURNED`, nút chính hành động hiển thị **"Hoàn trả tiền cọc"**.
- **Tích hợp vào `PaymentSummarySection`**: Hiển thị trạng thái hoàn cọc và nút bấm nhanh.

### 6.2. Bộ Từ Điển Đa Ngôn Ngữ (`vi.json` / `en.json`)

```json
{
  "refund": {
    "title": "Hoàn Trả Tiền Cọc",
    "depositOriginal": "Tiền cọc ban đầu",
    "previouslyRefunded": "Đã hoàn trước đó",
    "availableDeposit": "Số dư cọc khả dụng",
    "deductionAmount": "Khấu trừ phụ phí (nếu có)",
    "deductionReason": "Lý do khấu trừ",
    "deductionPlaceholder": "VD: Giặt tẩy vết bẩn cà phê",
    "netRefundAmount": "Số tiền thực hoàn cho khách",
    "refundMethod": "Hình thức hoàn tiền",
    "bankName": "Ngân hàng thụ hưởng",
    "accountNumber": "Số tài khoản nhận",
    "accountHolder": "Tên chủ tài khoản",
    "note": "Ghi chú nội bộ",
    "confirmRefundBtn": "Xác nhận hoàn cọc & Đóng đơn",
    "refundSuccess": "Đã hoàn trả thành công {amount} cho khách hàng",
    "errors": {
      "notReturned": "Chỉ có thể hoàn cọc cho đơn hàng đã tiếp nhận đồ trả về",
      "amountPositive": "Số tiền hoàn phải lớn hơn 0",
      "amountExceeds": "Số tiền hoàn không được vượt quá số cọc khả dụng ({max})",
      "bankRequired": "Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng nhận tiền"
    }
  }
}
```

---

## 7. Đặc Tả API Backend

### 7.1. Danh Sách Endpoint

| Method | Endpoint | Quyền hạn | Mục đích |
|---|---|---|---|
| `GET` | `/api/admin/payments/deposit-balance/{bookingId}` | `ROLE_STAFF`, `ROLE_ADMIN` | Lấy chi tiết số dư cọc khả dụng và thông tin khách hàng |
| `POST` | `/api/admin/payments/refund` | `ROLE_STAFF`, `ROLE_ADMIN` | Thực hiện hoàn cọc, cập nhật đơn sang `COMPLETED` |

### 7.2. Chi Tiết Request & Response DTOs

#### A. GET `/api/admin/payments/deposit-balance/{bookingId}`
- **Response Success (200 OK)**:
```json
{
  "code": 200,
  "message": "Thành công",
  "data": {
    "bookingId": 105,
    "bookingCode": "BK20261105-001",
    "bookingStatus": "RETURNED",
    "totalDepositCollected": 2000000.00,
    "totalPreviousRefunded": 0.00,
    "netAvailableRefund": 2000000.00,
    "customerName": "Nguyễn Mai Anh",
    "customerPhone": "0987654321",
    "customerEmail": "maianh@example.com"
  },
  "timestamp": "2026-11-01T23:00:00"
}
```

#### B. POST `/api/admin/payments/refund`
- **Request Body**:
```json
{
  "bookingId": 105,
  "refundAmount": 1800000.00,
  "deductionAmount": 200000.00,
  "deductionReason": "Khấu trừ giặt vết bẩn cà phê",
  "paymentMethod": "BANK_TRANSFER",
  "bankName": "Techcombank",
  "bankAccountNumber": "1903456789012",
  "bankAccountHolder": "NGUYEN MAI ANH",
  "bankTransactionId": "FT2630599881",
  "note": "Khách đồng ý khấu trừ 200k"
}
```
- **Response Success (200 OK)**:
```json
{
  "code": 200,
  "message": "Hoàn tiền cọc và hoàn tất đơn hàng thành công",
  "data": {
    "paymentId": 302,
    "paymentCode": "PAY-20261101-ABCD",
    "bookingId": 105,
    "bookingCode": "BK20261105-001",
    "transactionType": "REFUND",
    "paymentMethod": "BANK_TRANSFER",
    "amount": 1800000.00,
    "status": "SUCCESS",
    "bookingStatus": "COMPLETED",
    "refundedAt": "2026-11-01T23:05:00"
  },
  "timestamp": "2026-11-01T23:05:00"
}
```

---

## 8. Thay Đổi Cơ Sở Dữ Liệu
- Tận dụng bảng `payments` đã tạo ở Flyway migration `V15__create_payments_table.sql` với `transaction_type = 'REFUND'`.
- Lưu trữ thông tin ngân hàng thụ hưởng của khách trong cột `note` hoặc trường ngân hàng tương ứng. Không cần migration DB mới.

---

## 9. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

### Kịch bản 1: Hoàn cọc 100% nguyên vẹn
- **Given**: Đơn `BK-001` đang ở trạng thái `RETURNED`, đã cọc 2.000.000 đ, chưa từng hoàn cọc.
- **When**: Nhân viên xác nhận hoàn cọc 2.000.000 đ tiền mặt.
- **Then**: Hệ thống tạo bản ghi chi tiền loại `REFUND`, trạng thái đơn chuyển sang `COMPLETED`, gửi email `deposit-refunded.html` cho khách.

### Kịch bản 2: Hoàn cọc sau khi khấu trừ phụ phí
- **Given**: Đơn `BK-002` có cọc khả dụng 1.500.000 đ, phát sinh khấu trừ 200.000 đ.
- **When**: Nhân viên nhập khấu trừ 200.000 đ kèm lý do và hoàn 1.300.000 đ qua chuyển khoản.
- **Then**: Hệ thống lưu phiếu chi 1.300.000 đ, chuyển đơn sang `COMPLETED`, lưu vết khấu trừ rõ ràng trong Audit Trail.

### Kịch bản 3: Chặn hoàn cọc khi đơn chưa RETURNED
- **Given**: Đơn `BK-003` đang ở trạng thái `DELIVERED` hoặc `PENDING`.
- **When**: Nhân viên cố gắng gọi API hoàn cọc.
- **Then**: Hệ thống trả về lỗi `400 BAD_REQUEST` (`BOOKING_NOT_RETURNED`).

---

## 10. Kế Hoạch Kiểm Thử
- **Unit Test Backend (JUnit 5 + Mockito + MockMvc)**:
  - `PaymentServiceTest`: Kiểm tra công thức tính `netAvailableRefund`, chặn khi đơn chưa `RETURNED`, chặn khi số tiền hoàn vượt cọc khả dụng, kiểm tra chuyển trạng thái `COMPLETED`.
  - `AdminPaymentControllerTest`: Kiểm tra phân quyền RBAC và validation payload.
- **Frontend Test (Vitest + RTL)**:
  - `RefundDepositModal.test.tsx`: Kiểm tra hiển thị đúng các số liệu cọc, tự động tính thực hoàn khi nhập khấu trừ, validate thông tin ngân hàng.
- **Playwright E2E UI Test**:
  - Luồng nhận trả đồ $\rightarrow$ mở modal hoàn cọc $\rightarrow$ xác nhận chi tiền $\rightarrow$ kiểm tra đơn tự động hoàn tất `COMPLETED` và lịch sử thanh toán cập nhật phiếu chi `REFUND`.
- **Mục tiêu Coverage**: $\ge 80\%$ line và branch coverage.

---

## 11. Checklist Hoàn Thành (Definition of Done)
- [x] Soạn thảo và chuẩn hóa tài liệu đặc tả `PAY-002`.
- [x] Tạo template email `deposit-refunded.html` trong Server.
- [x] Backend Core: DTOs `DepositBalanceResponse`, `RefundPaymentRequest`, `RefundPaymentResponse`.
- [x] Backend Business Service & Controller: `getDepositBalance`, `refundDeposit`.
- [x] Backend Unit Tests $\ge 80\%$ coverage (Đạt 98% line, 81% branch Service; 100% line & branch Controller).
- [x] Frontend CRM: Services, hooks, i18n, Component `RefundDepositModal`.
- [x] Frontend Unit Tests (Vitest) $\ge 80\%$ coverage (Đạt 100% payment services/queries).
- [x] Playwright E2E UI Test pass 100% (4/4 payment tests pass).
- [x] Cập nhật bảng theo dõi trong `docs/FEATURES.md` và `CHANGELOG.md`.
