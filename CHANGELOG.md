# Changelog - Chickie Studio

Mọi thay đổi đáng chú ý của dự án **Chickie Studio** sẽ được ghi chép lại tại file này.
Định dạng dựa trên [Keep a Changelog](https://keepachangelog.com/vi/1.0.0/), và tuân thủ [Semantic Versioning](https://semver.org/lang/vi/).

---

## [Unreleased]

### Fixed
- **Sửa lỗi hiển thị UI công tắc trạng thái và đồng bộ Design Tokens (CRM & Client)**:
  - Khắc phục lỗi thanh trượt `Switch` bị mất nền track (trong suốt) bằng cách bổ sung ánh xạ đầy đủ các token shadcn tiêu chuẩn (`primary`, `input`, `background`, `border`, `ring`, v.v.) vào `tailwind.config.ts`.
  - Khắc phục lỗi khối nền chữ nhật vuông thừa (background box) sau nút `Switch` bằng cách chuẩn hóa `Switch.tsx`: chỉ bọc `div` khi có `label`/`hint`/`error`, truyền trực tiếp `className` vào `SwitchPrimitive`.
  - Nâng cấp cột trạng thái trong trang Quản lý nhân viên (`/staffs`) với công tắc Switch sắc sảo và Status Pill Badge mềm mại bo tròn có chấm tròn trạng thái sinh động.

### Added
- **Cơ chế giữ chỗ tạm thời & Tự động nhả slot khi quá hạn cọc (BOK-007 - ✅ DONE)**:
  - **Database Migration & Schema Alignment (Giai đoạn 1)**:
    - Flyway Migration `V14__add_booking_hold_expiry_and_auto_release.sql`: bổ sung `hold_expires_at` (DATETIME) và `extension_count` (INT DEFAULT 0), composite index `idx_bookings_hold_cleanup(status, hold_expires_at)`.
    - Cập nhật entity JPA `Booking`, `BookingResponse` DTO, và method repository `findByStatusAndHoldExpiresAtLessThanEqual`.
  - **Backend Core Logic, Scheduler & Email Integration (Giai đoạn 2)**:
    - Tự động gán `holdExpiresAt = now + 120 phút` khi tạo đơn đặt thuê mới (`PENDING`).
    - `BookingHoldCleanupTask`: Scheduler chạy định kỳ mỗi 5 phút (`cron = 0 */5 * * * *`), tự động quét và chuyển đơn quá hạn sang `CANCELLED`, ghi audit trail `SYSTEM - Tự động hủy do quá hạn thanh toán cọc`.
    - API Quản trị: `POST /api/admin/bookings/{id}/extend-hold` cho phép nhân viên gia hạn giữ chỗ (tối đa 3 lần, mỗi lần tối đa 120 phút, yêu cầu lý do ghi chép rõ ràng) và `POST /api/admin/bookings/release-expired-holds` hỗ trợ kích hoạt thủ công.
    - Tích hợp email thông báo đơn quá hạn giữ chỗ `booking-expired.html` (Thymeleaf template song ngữ).
  - **Next.js Client Hold Countdown Timer (Giai đoạn 3)**:
    - Component `CountdownTimer`: hiển thị đếm ngược thời gian thực (phút:giây), tự động chuyển sang màu cảnh báo hổ phách/đỏ khi thời gian $le 15$ phút, phát sóng sự kiện khi hết hạn.
    - Tích hợp `HoldCountdown` vào trang tra cứu đơn hàng `/tra-cuu-don`, tự động reload dữ liệu khi hết hạn cọc.
    - Đa ngôn ngữ song ngữ Việt - Anh `vi.json` & `en.json` 100% parity cho Client.
  - **Giao Diện Quản Trị CRM (Giai đoạn 4)**:
    - Modal gia hạn cọc `ExtendHoldModal`: SCSS Modules 0% inline CSS, các preset nhanh (+30m, +60m, +120m), trường nhập phút tùy chỉnh (1-120) và lý do bắt buộc ($ge 5$ ký tự), tự động khóa khi đã gia hạn 3/3 lần.
    - Bảng danh sách đơn hàng `OrdersPage`: hiển thị Hold Remaining Badge theo thời gian thực (xanh/vàng/đỏ/xám), thẻ đếm số lần gia hạn `(+X/3)`, nút thao tác nhanh "Gia hạn cọc" với biểu tượng đồng hồ.
    - Modal chi tiết đơn `BookingDetailModal`: bổ sung thông tin hạn giữ chỗ hiện tại và nút gia hạn cọc ở footer.
    - Đa ngôn ngữ song ngữ Việt - Anh `vi.json` & `en.json` 100% parity cho CRM.
  - **Kiểm Thử Toàn Diện & Đạt Chuẩn CI/CD (Giai đoạn 5)**:
    - Server: 327/327 tests PASS, JaCoCo line và branch coverage $ge 80%$.
    - Client: 476/476 tests PASS, Playwright E2E test PASS, typecheck PASS.
    - CRM: 379/379 tests PASS, Playwright E2E test PASS, ESLint 0 warning/error, typecheck PASS.

- **Lịch Thuê Calendar & Điều Phối Lịch Kho Đồ Trên CRM (BOK-006 - ✅ DONE)**:
  - **Frontend CRM (React Vite + TanStack Query + SCSS Modules)**:
    - **Kiến trúc Dual-View UI/UX Pro Max**:
      - `CalendarPage.tsx`: Màn hình điều phối trung tâm với View Switcher mượt mà giữa Lịch Đơn Thuê (`calendar`) và Timeline Kho Đồ (`timeline`), bộ điều hướng tháng thông minh (`Tháng trước`, `Hôm nay`, `Tháng sau`), bộ lọc trạng thái đơn và thanh tìm kiếm tức thì.
      - `BookingCalendarView.tsx`: Chế độ xem lịch tháng lưới 7 cột (Thứ 2 → Chủ nhật), hiển thị badge ngày hôm nay, các chip đơn thuê tương tác cao theo mã màu trạng thái đơn (`PENDING`, `CONFIRMED`, `DEPOSITED`, `DELIVERED`, `RETURNED`, `COMPLETED`, `CANCELLED`, `OVERDUE`), gom nhóm `+N đơn khác`.
      - `ItemTimelineView.tsx`: Chế độ xem Gantt Timeline theo dõi đồ vật lý (Barcode, Biến thể, Phân loại, Trạng thái), cột sticky bên trái và bảng thời gian dải ngày trong tháng. Trực quan hóa block sự kiện thuê và block đệm giặt sấy (`bufferDays = 1` cho trang phục) với họa tiết diagonal hatching.
      - `BookingDetailModal.tsx`: Hộp thoại xem chi tiết thông tin khách hàng, số điện thoại, thời gian thuê, tổng tiền thuê/cọc và danh sách hiện vật trong đơn kèm nút thao tác đổi món đồ và dời ngày.
      - `ReassignItemModal.tsx`: Hộp thoại điều phối đổi món đồ vật lý cùng biến thể, tự động kiểm tra đồ trống trong kho, lý do đổi đồ và cập nhật tức thì.
      - `RescheduleModal.tsx`: Hộp thoại dời ngày thuê với xác thực ngày bắt đầu/kết thúc hợp lệ, lý do dời lịch và cảnh báo xung đột nếu trùng lịch.
    - **Tuân thủ Tuyệt đối Quy định UI & Zero Inline CSS**:
      - 100% style viết qua SCSS Modules (`.module.scss`) và Tailwind CSS utilities, TUYỆT ĐỐI không sử dụng `style={{ ... }}`.
      - Tái sử dụng đồng bộ các component chuẩn hóa: `Modal`, `Button`, `Spinner`, `StatusBadge`, `Card`, `Notify`.
      - Thiết kế thẩm mỹ Chickie Studio: tông màu đỏ rượu burgundy (`#641d2b`), typography tiêu đề Lora serif sang trọng, tương tác micro-animations mượt mà.
    - **State Management & Services**:
      - `dispatch.service.ts`: Kết nối 5 RESTful endpoints của Dispatch API qua `apiClient`.
      - `dispatchKeys.ts`: Quản lý query key phân cấp cho cache TanStack Query.
      - `useDispatch.ts`: Custom query & mutation hooks tự động làm mới cache khi điều phối hoàn tất.
      - `vi.json` & `en.json`: Bổ sung toàn bộ từ điển song ngữ Việt - Anh cho module dispatch.
      - Tích hợp điều hướng `/calendar` và chuyển hướng tự động `/dispatch` vào hệ thống route bảo vệ bởi `RoleGuard` (`AppLayout` & `MainDashboardLayout`).
    - **Kiểm thử Tự động & Chất lượng Code**:
      - 24/24 Vitest unit/integration tests cho module dispatch (`dispatch.service.test.ts`, `dispatchKeys.test.ts`, `BookingCalendarView.test.tsx`, `ItemTimelineView.test.tsx`, `BookingDetailModal.test.tsx`, `ReassignItemModal.test.tsx`, `RescheduleModal.test.tsx`, `CalendarPage.test.tsx`) pass 100%.
      - Toàn bộ suite CRM: 92/92 test files pass (363/363 tests), line & branch coverage đạt ngưỡng $\ge 80\%$.
      - Playwright E2E UI tests (`e2e/dispatch.spec.ts`) pass 100% kiểm tra trọn vẹn luồng xác thực, mở lịch, xem modal chi tiết, chuyển đổi Gantt timeline và quan sát đệm giặt sấy.
      - Lint (`npm run lint`), Typecheck (`npm run typecheck`), và Production Build (`npm run build`) pass 100% không lỗi/cảnh báo.
  - **Database Migration (Flyway V13)**:
    - Bổ sung trường `action` (`VARCHAR(50) DEFAULT 'STATUS_CHANGE'`) vào bảng `booking_status_histories` phục vụ ghi vết phân loại hành vi điều phối (`REASSIGN_ITEM`, `RESCHEDULE_DATES`).
    - Đánh composite index `idx_booking_items_timeline_lookup` trên `booking_items (product_item_id, rental_start_date, rental_end_date)` tối ưu hóa truy vấn dòng thời gian Timeline.
  - **Backend Spring Boot 3**:
    - **DTOs**: `CalendarDispatchResponse`, `CalendarBookingDto`, `CalendarItemDto`, `TimelineDispatchResponse`, `TimelineResourceDto`, `TimelineEventDto`, `AvailableReplacementDto`, `ReassignItemRequest`, `ReassignItemResponse`, `RescheduleBookingRequest`, `RescheduleBookingResponse`.
    - **Repository Layer**:
      - `BookingRepository.findCalendarBookings`: Truy vấn đơn hàng theo dải ngày, trạng thái và từ khóa tìm kiếm.
      - `BookingItemRepository.findTimelineEvents`: Truy vấn các booking items cho dòng thời gian kèm dải ngày đệm giặt ủi `bufferDays`.
      - `BookingItemRepository.findOverlappingItemsByProductItem`: Kiểm tra giao thoa thời gian của từng món đồ vật lý.
      - `ProductItemRepository.findTimelineResources`: Lấy danh sách tài nguyên món đồ vật lý gom nhóm theo danh mục và từ khóa.
    - **DispatchService**: Triển khai đầy đủ các quy tắc nghiệp vụ BR-01..BR-03:
      - `getCalendarData`: Lấy dữ liệu dạng Calendar lưới ngày kèm tổng tiền và danh sách item.
      - `getTimelineData`: Trích xuất tài nguyên và các block sự kiện kèm ngày đệm giặt ủi `bufferDays`.
      - `getAvailableReplacements`: Tìm kiếm các món đồ thay thế cùng biến thể (BR-02) không bị trùng lịch.
      - `reassignItem`: Đổi món đồ vật lý an toàn, kiểm tra trùng lịch (BR-01), cập nhật `booking_items` và ghi log vết Audit Trail `booking_status_histories` (BR-03: `action = REASSIGN_ITEM`).
      - `rescheduleBooking`: Dời ngày thuê, kiểm tra xung đột từng món đồ trong đơn, tự động tính lại tổng tiền thuê theo số ngày mới và ghi log Audit Trail (BR-03: `action = RESCHEDULE_DATES`).
    - **AdminDispatchController**: 5 RESTful endpoints phân quyền `@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")`:
      - `GET /api/admin/dispatch/calendar`
      - `GET /api/admin/dispatch/timeline`
      - `GET /api/admin/dispatch/available-replacements`
      - `POST /api/admin/dispatch/reassign-item`
      - `POST /api/admin/dispatch/reschedule`
    - **Bộ Kiểm Thử Tự Động**: 34 unit & integration tests (`DispatchServiceTest`, `AdminDispatchControllerTest`) pass 100%, JaCoCo coverage line và branch đều đạt $\ge 80\%$, toàn bộ test suite server (304/304 tests) pass 100%, `mvn verify` PASS.
- **Quản Lý Danh Sách Tài Khoản Nhân Viên CRM (AUTH-004 - ✅ DONE)**:
  - **Frontend CRM**:
    - Xây dựng giao diện trang `/staffs` tại `crm/src/pages/staffs/StaffsPage.tsx` đạt chuẩn UI/UX Pro Max và Design System Chickie Studio:
      - 3 thẻ thống kê `StatCard` sắc sảo (Tổng nhân viên, Đang hoạt động, Đang bị khóa) phản hồi dữ liệu theo thời gian thực.
      - Thanh công cụ tìm kiếm và lọc tức thì theo từ khóa, chức vụ (`ROLE_ADMIN`, `ROLE_STAFF`) và trạng thái hoạt động (`ACTIVE`, `LOCKED`).
      - Bảng dữ liệu `DataTable` phân trang 10 dòng/trang, cột hiển thị avatar chữ cái đầu, tên đăng nhập, thông tin liên hệ (Email, SĐT), huy hiệu chức vụ `StatusBadge`, ngày tạo tài khoản.
      - Cột thao tác với công tắc `Switch` chuyển đổi trạng thái `ACTIVE` / `LOCKED` tích hợp hộp thoại xác nhận `ConfirmModal` phòng ngừa thao tác nhầm; các nút hành động chỉnh sửa thông tin và đặt lại mật khẩu với icon WAI-ARIA.
    - Xây dựng bộ ba modal nghiệp vụ chuẩn accessibility:
      - `CreateStaffModal`: Biểu mẫu thêm nhân viên mới với Zod validation, kiểm tra mật khẩu mạnh (tối thiểu 8 ký tự, chữ hoa, chữ thường, chữ số) và nút tạo nhanh mật khẩu ngẫu nhiên an toàn (`generateRandomPassword`).
      - `EditStaffModal`: Biểu mẫu cập nhật họ tên, email, số điện thoại và vai trò tài khoản nhân viên.
      - `ResetPasswordModal`: Biểu mẫu cấp lại mật khẩu mới cho nhân viên kèm tính năng tự sinh mật khẩu ngẫu nhiên một chạm.
    - Định tuyến và bảo vệ truy cập: Bổ sung mục "Nhân viên" trên thanh điều hướng bên (Sidebar Navigation) và thanh Mobile Nav; bảo vệ route `/staffs` bằng `RoleGuard allowedRoles={["ROLE_ADMIN"]}` ngăn chặn nhân viên truy cập trái phép.
    - Đa ngôn ngữ (i18n): Bổ sung đầy đủ toàn bộ từ khóa song ngữ tiếng Việt (`vi.json`) và tiếng Anh (`en.json`) cho phân hệ nhân sự.
    - Không sử dụng inline CSS, 100% tuân thủ CSS Modules (`StaffsPage.module.scss`, `CreateStaffModal.module.scss`) và tiện ích Tailwind.
    - Bộ kiểm thử tự động: 24 Vitest tests pass 100% (`StaffsPage.test.tsx`, `CreateStaffModal.test.tsx`, `EditStaffModal.test.tsx`, `ResetPasswordModal.test.tsx`, `staff.service.test.ts`, `staffKeys.test.ts`, `password.test.ts`) và Playwright E2E route protection test (`staffs.spec.ts`).
  - **Backend Server**:
    - DTOs: `CreateUserRequest`, `UpdateUserRequest`, `UpdateUserStatusRequest`, `ResetPasswordRequest`, cập nhật `UserResponse` bổ sung `createdAt`.
    - `UserSpecification`: Tiêu chí lọc động an toàn theo từ khóa tìm kiếm (`username`, `fullName`, `email`, `phone`), vai trò (`ROLE_ADMIN`, `ROLE_STAFF`) và trạng thái (`ACTIVE`, `LOCKED`).
    - `UserRepository`: Mở rộng `JpaSpecificationExecutor<User>`, bổ sung các truy vấn kiểm tra trùng lặp email/username ngoại trừ chính mình và đếm số lượng admin đang hoạt động.
    - `UserService` & `UserServiceImpl`: Triển khai đầy đủ các quy tắc nghiệp vụ BR-01..BR-05:
      - Mã hóa mật khẩu bằng `BCryptPasswordEncoder` ($strength = 10$).
      - Thu hồi tức thì toàn bộ Refresh Token (`refreshTokenRepository.revokeAllByUser`) khi khóa tài khoản hoặc đặt lại mật khẩu.
      - Chặn tuyệt đối hành vi Admin tự khóa tài khoản của chính mình hoặc tự giáng quyền.
      - Bảo vệ bất biến tài khoản Root Admin (`admin`).
      - Đảm bảo hệ thống luôn duy trì ít nhất 1 tài khoản `ROLE_ADMIN` ở trạng thái `ACTIVE`.
    - `AdminUserController`: 6 RESTful endpoints bảo vệ bởi `@PreAuthorize("hasRole('ADMIN')")`:
      - `GET /api/admin/users`: Lấy danh sách có phân trang, tìm kiếm và bộ lọc.
      - `GET /api/admin/users/{id}`: Xem chi tiết nhân viên.
      - `POST /api/admin/users`: Tạo mới tài khoản (201 Created).
      - `PUT /api/admin/users/{id}`: Cập nhật thông tin và vai trò.
      - `PATCH /api/admin/users/{id}/status`: Khóa hoặc kích hoạt tài khoản.
      - `POST /api/admin/users/{id}/reset-password`: Đặt lại mật khẩu.
    - Bộ kiểm thử tự động toàn diện: 31 tests mới (`UserServiceTest`, `AdminUserControllerTest`, `UserSpecificationTest`) pass 100%, JaCoCo coverage: 96.3% stmts / 80% branch cho service, 100% cho controller; toàn bộ test suite server (269/269 tests) pass 100%, `mvn verify` PASS.

- **Chuẩn Hóa Design System Giai Đoạn P2: Hợp Nhất Button Variants/Sizes & Token destructive/danger (UI-P2 - ✅ DONE)**:
  - Mở rộng `buttonVariants` trong `client/src/components/ui/Button/Button.tsx` đồng bộ 100% với CRM: bổ sung `outline`, `ghost`, `destructive` và `default`, `lg`, `icon`.
  - Chuẩn hóa hai chiều token phản hồi ngữ nghĩa: `danger` và `destructive` đều trỏ `var(--color-danger, #D9383A)` trong cả `client/tailwind.config.ts` và `crm/tailwind.config.ts`.
  - Bổ sung unit tests: `client/src/styles/tokens.test.ts` (6/6 pass), mở rộng `client/src/components/ui/Button/Button.test.tsx` (8/8 pass) và `crm/src/styles/tokens.test.ts` (10/10 pass).

- **Chuẩn Hóa Design System Giai Đoạn P1: Typography & Cú Pháp Biến RGB (UI-P1 - ✅ DONE)**:
  - Đồng bộ typography toàn hệ thống sang `Lora` (Serif / Heading) và `Be Vietnam Pro` (Sans / Body) cho cả Client và CRM, giữ alias backward compatibility (`playfair`, `inter`).
  - Cập nhật Google Fonts nhúng trong `crm/index.html` sang `Lora` + `Be Vietnam Pro` (subset `vietnamese`).
  - Thêm biến RGB kênh số `--color-burgundy-rgb: 100 29 43;` và `--color-ink-rgb: 48 37 40;` vào tokens CRM.
  - Cập nhật `crm/tailwind.config.ts` hỗ trợ cú pháp `<alpha-value>` cho `burgundy` và `ink`.
  - Cập nhật các tài liệu chuẩn: `docs/DESIGN_SYSTEM.md`, `docs/UI_UX_ENGINEERING_RULES.md`, `design-system/chickie-studio/MASTER.md`.
  - Thêm unit test kiểm tra tự động `crm/src/styles/tokens.test.ts` (8/8 pass 100%, 0 lint warnings, 0 typecheck errors).

- **Hoàn Tất Tích Hợp Email Đặt Thuê Trực Tuyến & Thông Báo Tự Động (BOK-001 - ✅ DONE)**:
  - Bổ sung trường nhập liệu `email` chuẩn UI/UX Pro Max trên [`BookingForm.tsx`](file:///D:/chickie-studio/client/src/components/features/products/BookingForm/BookingForm.tsx) với icon `Mail`, nhãn rõ ràng, chú thích tự động gửi vé điện tử và mã VietQR.
  - Cập nhật schema xác thực Zod [`booking.schema.ts`](file:///D:/chickie-studio/client/src/components/features/products/BookingForm/booking.schema.ts): kiểm tra bắt buộc và định dạng email RFC chuẩn, có inline error message tiếng Việt/tiếng Anh.
  - Đồng bộ kiểu dữ liệu `customerEmail` trên các interface [`CreateBookingRequest`](file:///D:/chickie-studio/client/src/types/booking.ts), [`BookingResponse`](file:///D:/chickie-studio/client/src/types/booking.ts) và API client [`createBooking`](file:///D:/chickie-studio/client/src/lib/api/booking.ts).
  - Tích hợp thông báo email nhận vé trên [`BookingSuccessModal.tsx`](file:///D:/chickie-studio/client/src/components/features/products/BookingSuccessModal/BookingSuccessModal.tsx) và trang hóa đơn chi tiết `/booking/success/[code]`.
  - Khai báo đầy đủ các khóa bản dịch đa ngôn ngữ `email`, `emailPlaceholder`, `emailHelp`, `emailRequired`, `emailInvalid` đồng bộ 100% trong `vi.json` và `en.json`.
  - Kiểm thử tự động: 449/449 unit tests pass 100%, 25/25 kịch bản Playwright E2E pass 100%, coverage line > 92% (vượt ngưỡng 80%), 0 inline CSS.
- **Hệ Thống Thông Báo Qua Email: Xác Nhận Đặt Lịch, Cọc & Nhắc Lịch Thuê (SET-003 - Backend ✅ DONE)**:
  - Triển khai hạ tầng gửi email HTML tự động qua Spring Boot `JavaMailSender` và Thymeleaf template engine với thread pool bất đồng bộ `@EnableAsync` (`mailTaskExecutor`).
  - Thiết kế 7 bộ mẫu HTML email chuẩn thương hiệu Chickie Studio tông màu Burgundy (`#641D2B`), Gold và Ivory: `booking-confirmation.html` (kèm mã VietQR động & link tra cứu), `deposit-received.html`, `pickup-reminder.html`, `return-reminder.html`, `return-completed.html`, `booking-expired.html`, `fitting-confirmation.html`.
  - Migration Flyway `V12__create_notification_logs_and_add_booking_email.sql`: bổ sung cột `customer_email` vào bảng `bookings` và tạo bảng lưu nhật ký `notification_logs` với đầy đủ indexes.
  - Tự động kích hoạt gửi email xác nhận ngay khi tạo đơn mới (`BookingService.createBooking`) và gửi email cập nhật trạng thái khi xác nhận cọc/nhận đồ/trả đồ (`BookingService.updateBookingStatus`).
  - Cung cấp API quản trị CRM tra cứu lịch sử gửi (`GET /api/admin/bookings/{id}/notifications`) và gửi lại email (`POST /api/admin/bookings/{id}/resend-email`) phân quyền `ADMIN, STAFF`.
  - Bộ kiểm thử tự động toàn diện: 239/239 tests pass (0 failures), JaCoCo line coverage > 90% và branch coverage $\ge 80\%$ (`mvn verify` PASS 100%).

- **Định Tuyến Chuyên Biệt Theo Ngành Nghề Kinh Doanh & Kích Hoạt Menu Tự Động (Phương Án A)**:
  - Khai báo các semantic routes chuyên biệt trực tiếp cho 4 trụ cột kinh doanh cốt lõi thay vì dùng query params (`?type=...`):
    - 👗 Thuê trang phục: `/thue-trang-phuc` (catalog) và `/thue-trang-phuc/[slug]` (chi tiết sản phẩm).
    - 📷 Thuê máy ảnh: `/thue-may-anh` (catalog) và `/thue-may-anh/[slug]` (chi tiết sản phẩm).
    - 📸 Dịch vụ chụp: `/dich-vu-chup` (catalog) và `/dich-vu-chup/[slug]` (chi tiết sản phẩm).
    - ✨ Lookbook: `/lookbook` (catalog) và `/lookbook/[slug]` (chi tiết sản phẩm).
  - Duy trì tính tương thích ngược hoàn toàn cho các đường dẫn cũ `/products` và `/products/[slug]`.
  - Tách component tái sử dụng `ProductDetailView` (`src/components/features/products/ProductDetailView`) đồng bộ UI, breadcrumbs thông minh theo trụ cột, biểu mẫu đặt lịch, cam kết dịch vụ và danh sách sản phẩm liên quan.
  - Tự động kích hoạt trạng thái active trên thanh Header khi người dùng duyệt danh mục hoặc xem chi tiết bất kỳ sản phẩm nào thuộc trụ cột tương ứng thông qua tiền tố đường dẫn `pathname.startsWith(item.href)`.
  - Cập nhật `ProductCard` và `FeaturedProductsTabs` tự động điều hướng tới semantic route chuyên biệt theo loại sản phẩm (`CAMERA` -> `/thue-may-anh/...`, `COSTUME` -> `/thue-trang-phuc/...`, `PHOTOGRAPHY` -> `/dich-vu-chup/...`).
  - Toàn bộ 90 bộ test files (447 unit tests) đạt pass 100%, TypeScript typecheck & ESLint pass 0 lỗi.

- **Hạ Tầng Đa Ngôn Ngữ Song Ngữ Tiếng Việt / Tiếng Anh Cho Client (CNT-007 - ✅ DONE)**:
  - Tích hợp `next-intl` App Router với phân tầng đường dẫn `src/app/[locale]/` (`vi`/`en`).
  - Cấu hình middleware `src/middleware.ts` tự động điều hướng locale lạ về mặc định `/vi/...` và giữ nguyên tiền tố locale.
  - Tự động sinh thẻ alternate quốc tế hoá (`hreflang` / `alternates.languages`) trong `generateMetadata()` cho SEO chuẩn.
  - Thiết kế `LanguageSwitcher` với các biến thể `pill`, `compact` và biến thể `icon` tối ưu diện tích bằng nút tròn 44x44px chứa icon Globe kèm huy hiệu mini.
  - Tái cấu trúc Header: tập trung vào các ngành nghề kinh doanh cốt lõi (Thuê trang phục, Thuê máy ảnh, Dịch vụ chụp, Lookbook), bỏ màu nền trong suốt, loại bỏ hoàn toàn hiện tượng ngắt dòng khó coi.
  - Đồng bộ 100% keys giữa `vi.json` và `en.json`, vượt qua toàn bộ unit tests, accessibility tests và Playwright E2E tests.

- **Client Route Navigation & Loading Feedback Optimization (UI/UX Pro Max)**:
  - Tích hợp thanh tiến trình điều hướng toàn cục `NavigationProgressBar` (`src/components/common/NavigationProgressBar`) chạy ở cạnh trên màn hình với tông màu Burgundy `#641D2B` và ánh vàng kim sang trọng, animation tăng tốc GPU (`transform: scaleX(...)`), tuân thủ 100% quy tắc cấm inline CSS.
  - Hiển thị micro-indicator góc trên bên phải khi đang chuyển trang: "Đang chuyển trang..." / "Navigating...", hỗ trợ đầy đủ `role="progressbar"`, `role="status"` và chuẩn trợ năng WCAG.
  - Bổ sung `src/app/[locale]/loading.tsx` và `src/app/[locale]/products/loading.tsx` hỗ trợ React Suspense streaming: hiển thị khung xương skeleton (banner, bộ lọc danh mục và 8 thẻ sản phẩm) lập tức khi chuyển route thay vì đứng hình.
  - Tối ưu hóa `Header.tsx`: bật `prefetch={true}` trên toàn bộ liên kết điều hướng mảng kinh doanh, trang tĩnh và mobile drawer; phản hồi click tức thì (<100ms) với trạng thái pending (`pendingHref`) hiển thị hiệu ứng pulse và biểu tượng tải nhỏ trên link được click.
  - Bổ sung tín hiệu timeout 3 giây (`AbortSignal.timeout(3000)`) cho các lời gọi API công khai (`getPublicCategories`, `getPublicProducts`, `getHomeFeaturedData`) chống nghẽn kết nối khi mạng chậm hoặc backend đang khởi động.
  - Đồng bộ đa ngôn ngữ `vi.json` và `en.json` với các khóa `navigating` và `progressBarLabel`.
  - Bộ kiểm thử tự động đạt độ bao phủ 95.98% stmts / 84.38% branch (Vitest 430 tests) và pass 100% 25 kịch bản Playwright E2E.

- **Full Spec Suite Completion (50/50 Features)**:
  - Hoàn tất 100% hồ sơ đặc tả chi tiết (📝 SPEC) cho toàn bộ 50 tính năng của dự án Chickie Studio:
    - [docs/features/catalog/CAT-007-goi-y-phu-kien-di-kem.md](docs/features/catalog/CAT-007-goi-y-phu-kien-di-kem.md): Gợi ý phụ kiện phối kèm thông minh (Cross-selling), Flyway V19.
    - [docs/features/booking/BOK-008-don-thue-nhom-ky-yeu-so-luong-lon.md](docs/features/booking/BOK-008-don-thue-nhom-ky-yeu-so-luong-lon.md): Hỗ trợ đơn thuê nhóm kỷ yếu số lượng lớn qua Excel, chiết khấu bậc thang, Flyway V20.
    - [docs/features/booking/BOK-009-bien-ban-ban-giao-do-chup-anh.md](docs/features/booking/BOK-009-bien-ban-ban-giao-do-chup-anh.md): Biên bản bàn giao đồ có chụp ảnh hiện trạng và ký nhận điện tử, Flyway V21.
    - [docs/features/booking/BOK-010-dat-lich-thu-do-showroom.md](docs/features/booking/BOK-010-dat-lich-thu-do-showroom.md): Đặt lịch hẹn thử đồ trực tiếp tại showroom, khung giờ 45 phút, Flyway V22.
    - [docs/features/customer/CUS-003-quan-ly-ma-giam-gia-voucher.md](docs/features/customer/CUS-003-quan-ly-ma-giam-gia-voucher.md): Quản lý mã giảm giá / voucher khuyến mãi (% hoặc số tiền), Flyway V23.
    - [docs/features/customer/CUS-004-chinh-sach-uu-dai-hoc-sinh-sinh-vien.md](docs/features/customer/CUS-004-chinh-sach-uu-dai-hoc-sinh-sinh-vien.md): Chính sách ưu đãi giảm 10% và cọc linh hoạt cho Học sinh - Sinh viên, Flyway V24.
    - [docs/features/dashboard-report/RPT-003-thong-ke-san-pham-su-dung-kho.md](docs/features/dashboard-report/RPT-003-thong-ke-san-pham-su-dung-kho.md): Thống kê sản phẩm thuê nhiều (Top Rented) và tỷ lệ khai thác kho đồ.
    - [docs/features/content-seo/CNT-003-seo-metadata-sitemap-structured-data.md](docs/features/content-seo/CNT-003-seo-metadata-sitemap-structured-data.md): Cấu hình SEO Metadata, OpenGraph, dynamic `sitemap.xml` và schema JSON-LD.
    - [docs/features/content-seo/CNT-004-blog-chia-se-kinh-nghiem.md](docs/features/content-seo/CNT-004-blog-chia-se-kinh-nghiem.md): Blog cẩm nang chụp ảnh, gắn tag sản phẩm thuê trực tiếp trong bài, Flyway V25.
    - [docs/features/content-seo/CNT-005-lookbook-bo-suu-tap-theo-mua.md](docs/features/content-seo/CNT-005-lookbook-bo-suu-tap-theo-mua.md): Lookbook bộ sưu tập ảnh theo mùa kèm điểm ghim tương tác (Shoppable Hotspots), Flyway V26.
    - [docs/features/content-seo/CNT-006-thu-thap-hien-thi-danh-gia-khach.md](docs/features/content-seo/CNT-006-thu-thap-hien-thi-danh-gia-khach.md): Thu thập và kiểm duyệt đánh giá feedback kèm ảnh khách mặc thực tế, Flyway V27.
    - [docs/features/system-setting/SET-002-cau-hinh-banner-thong-diep-trang-chu.md](docs/features/system-setting/SET-002-cau-hinh-banner-thong-diep-trang-chu.md): Cấu hình banner trượt và thông điệp trang chủ Client, Flyway V28.
    - [docs/features/system-setting/SET-003-thong-bao-email-xac-nhan-va-nhac-lich.md](docs/features/system-setting/SET-003-thong-bao-email-xac-nhan-va-nhac-lich.md): Hệ thống thông báo qua Email: Xác nhận đặt lịch, cọc & nhắc lịch thuê (Chưa triển khai Zalo/SMS), Flyway V29.

### Changed
- **Reopen BOK-001 For Implementation**: Đánh dấu tính năng `BOK-001` (Đặt thuê trên Client) chuyển trạng thái `✅ DONE` $\rightarrow$ `🔄 REOPENED` để thực hiện lại theo yêu cầu mới: Bổ sung trường Email trên giao diện đặt đồ Client (`BookingForm.tsx`), tiếp nhận email trên Backend API DTO và kích hoạt gửi email xác nhận đặt đơn tự động (`SET-003`).
- **Notification Requirements Update (SET-003 & BOK-001)**:
  - Thay đổi yêu cầu kênh thông báo: Khách hàng đặt lịch thành công trên Client sẽ nhận Email xác nhận đặt đơn tự động (`booking-confirmation.html`) kèm chi tiết đơn, hạn giữ chỗ 60 phút và mã VietQR thanh toán 1 chạm.
  - Chuẩn hóa toàn bộ thông báo khách hàng xuyên suốt vòng đời đơn thuê (xác nhận cọc, nhắc lịch nhận đồ, nhắc lịch trả đồ, biên lai hoàn cọc, thông báo quá hạn giữ chỗ) qua kênh **Email** (Spring Boot Mail + Thymeleaf template).
  - Tạm thời chưa triển khai gửi tin qua Zalo ZNS và SMS Brandname để tối ưu chi phí hạ tầng và đảm bảo khách hàng nhận email chuyên nghiệp, chứa đầy đủ hóa đơn HTML, bảng giá, chi tiết trang phục và mã VietQR.
  - Cập nhật đồng bộ các tài liệu đặc tả liên quan: `SET-003`, `BOK-001`, `BOK-003`, `BOK-005`, `BOK-007`, `BOK-009`, `BOK-010`, `PAY-001`, `SET-001`.
- **Core Operations P1 Specs (SET-001, CAT-004, CUS-002)**:
  - Hoàn tất 100% hồ sơ đặc tả kỹ thuật cho toàn bộ các tính năng vận hành cốt lõi P1 của dự án:
    - [docs/features/system-setting/SET-001-cau-hinh-thong-tin-shop-tham-so.md](docs/features/system-setting/SET-001-cau-hinh-thong-tin-shop-tham-so.md): Cấu hình thông tin cửa hàng, hotline, địa chỉ, giờ mở cửa, số ngày đệm giặt ủi `bufferDays`, tỷ lệ cọc % và thời gian giữ chỗ tạm thời, Flyway migration V16.
    - [docs/features/catalog/CAT-004-quan-ly-goi-combo.md](docs/features/catalog/CAT-004-quan-ly-goi-combo.md): Quản lý gói combo trọn gói (Váy + Máy ảnh + Phụ kiện) với mức giá ưu đãi, kiểm tra khóa lịch an toàn đồng thời đa sản phẩm, Flyway migration V17.
    - [docs/features/customer/CUS-002-ghi-chu-noi-bo-danh-sach-den.md](docs/features/customer/CUS-002-ghi-chu-noi-bo-danh-sach-den.md): Ghi chú nội bộ khách hàng và quản lý danh sách đen (Blacklist) phòng chống bùng cọc/phá đồ, chặn tạo đơn online tự động cho khách rủi ro cao, Flyway migration V18.
- **Laundry & Garment Care Specs (Module CAT)**:
  - Soạn thảo đặc tả chi tiết [docs/features/catalog/CAT-008-hang-doi-giat-ui-sua-chua.md](docs/features/catalog/CAT-008-hang-doi-giat-ui-sua-chua.md): Hàng đợi quản lý giặt ủi, là hấp và sửa chữa trang phục sau khi khách trả đồ, quản lý gửi xưởng ngoài, cảnh báo xung đột lịch thuê kế tiếp trong vòng 48h và thủ tục nghiệm thu chất lượng đưa đồ về trạng thái `AVAILABLE`.
- **User & Staff Management Specs (Module AUTH)**:
  - Soạn thảo đặc tả chi tiết [docs/features/auth/AUTH-004-quan-ly-tai-khoan-nhan-vien.md](docs/features/auth/AUTH-004-quan-ly-tai-khoan-nhan-vien.md): Quản lý danh sách tài khoản nhân viên CRM (Tạo mới, Cập nhật, Khóa/Mở khóa, Đặt lại mật khẩu), cơ chế ngắt tức thì phiên Refresh Token khi khóa tài khoản và bảo vệ tài khoản Root Admin.
- **Dashboard & Financial Report Specs (Module RPT)**:
  - Soạn thảo đặc tả chi tiết [docs/features/dashboard-report/RPT-001-dashboard-canh-bao-van-hanh.md](docs/features/dashboard-report/RPT-001-dashboard-canh-bao-van-hanh.md): Màn hình điều hành trung tâm (Command Center), 4 thẻ KPI đầu ngày (giao/nhận/quá hạn/chờ cọc) và 4 hàng đợi xử lý nhanh 1 chạm kèm auto-refresh 60 giây.
  - Soạn thảo đặc tả chi tiết [docs/features/dashboard-report/RPT-002-bao-cao-doanh-thu-dong-tien.md](docs/features/dashboard-report/RPT-002-bao-cao-doanh-thu-dong-tien.md): Báo cáo tài chính phân định rạch ròi 3 dòng tiền: Doanh thu thuần, Dòng tiền ký quỹ cọc lưu động và Phân tích Tiền mặt vs Chuyển khoản, tích hợp biểu đồ trực quan và xuất file Excel `.xlsx`.
- **Payment & Deposit Specs (Module PAY)**:
  - Hoàn thành trọn bộ 5 hồ sơ đặc tả chi tiết cho Module Thanh Toán & Cọc:
    - [docs/features/payment/PAY-001-ghi-nhan-coc-thanh-toan-crm.md](docs/features/payment/PAY-001-ghi-nhan-coc-thanh-toan-crm.md): Ghi nhận thu cọc, thu tiền thuê bằng Tiền mặt / Chuyển khoản trên CRM, bất biến kế toán & phân quyền Void.
    - [docs/features/payment/PAY-002-quy-trinh-hoan-tra-tien-coc.md](docs/features/payment/PAY-002-quy-trinh-hoan-tra-tien-coc.md): Quy trình kiểm tra đồ & hoàn trả tiền cọc cho khách, tự động khấu trừ phụ phí và hoàn tất đơn sang `COMPLETED`.
    - [docs/features/payment/PAY-003-thu-phu-phi-tre-han-hu-hong.md](docs/features/payment/PAY-003-thu-phu-phi-tre-han-hu-hong.md): Biểu phí đền bù chuẩn hóa, tính phạt trễ hạn tự động và đính kèm ảnh bằng chứng hiện trạng hư hỏng.
    - [docs/features/payment/PAY-004-sinh-ma-vietqr-dong.md](docs/features/payment/PAY-004-sinh-ma-vietqr-dong.md): Sinh mã VietQR động Napas 247 theo đơn hàng, tự động điền số tiền và nội dung chuyển khoản 1 chạm.
    - [docs/features/payment/PAY-005-tich-hop-cong-thanh-toan-online.md](docs/features/payment/PAY-005-tich-hop-cong-thanh-toan-online.md): Tích hợp cổng thanh toán trực tuyến VNPay / MoMo, xác thực chữ ký HMAC-SHA512 qua IPN Webhook tự động.
    - [docs/features/payment/README.md](docs/features/payment/README.md): Lập bản đồ kiến trúc luồng tiền và vòng đời thanh toán của tiệm.
- **Schedule Coordination & Dispatch Specs (Module BOK)**:
  - Soạn thảo đặc tả chi tiết [docs/features/booking/BOK-006-lich-thue-dieu-phoi-calendar-crm.md](docs/features/booking/BOK-006-lich-thue-dieu-phoi-calendar-crm.md): Màn hình Calendar / Timeline Gantt điều phối món đồ vật lý, nghiệp vụ Reassign Item & Reschedule an toàn với khóa bi quan, API `/api/admin/dispatch/*`.
  - Soạn thảo đặc tả chi tiết [docs/features/booking/BOK-007-tu-dong-nha-slot-qua-han-coc.md](docs/features/booking/BOK-007-tu-dong-nha-slot-qua-han-coc.md): Cơ chế giữ chỗ tạm thời và tự động hủy đơn quá hạn cọc qua Background Scheduler, đồng hồ đếm ngược trên Client, Flyway V12 `hold_expires_at`.
- **UI Architecture (Client & CRM)**:
  - Tích hợp toàn bộ bộ UI Component (Button, TextField, PasswordField, SearchField, TextArea, Select, Checkbox, RadioGroup, Switch, Badge, Card, Spinner, Skeleton) và các primitives shadcn/ui trực tiếp vào `client/src/components/ui/` và `crm/src/components/ui/`.
  - Cấu hình path aliases `@chickie/ui` và `@chickie/ui/*` trỏ về `./src/components/ui` trong từng ứng dụng.
  - Bộ kiểm thử tự động toàn diện với vitest và vitest-axe: 134 tests (Client), 133 tests (CRM) đều pass với 0 lỗi accessibility và 0 inline CSS (`style={{ ... }}` = 0).
  - Tỷ lệ bao phủ kiểm thử: Client 97.44% lines, CRM 96.58% lines (vượt ngưỡng yêu cầu 80%).

### Removed
- Xóa hoàn toàn thư mục `packages/ui` và các file `package.json`, `package-lock.json`, `node_modules` ở thư mục gốc (monorepo root), giữ cấu trúc dự án sạch gọn chỉ gồm `client`, `crm`, `server`.

### Added
- **Docs & Architecture**:
  - Khởi tạo hệ thống tài liệu theo dõi tính năng [docs/FEATURES.md](docs/FEATURES.md) với 44 tính năng tổng thể (8 modules: AUTH, CAT, BOK, PAY, CUS, RPT, CNT, SET).
  - Hoàn thiện 100% hồ sơ đặc tả chi tiết (📝 SPEC) cho toàn bộ 17 tính năng cốt lõi P0 (MVP).
  - Khởi tạo mẫu đặc tả tính năng chuẩn [docs/features/_TEMPLATE.md](docs/features/_TEMPLATE.md).
  - Thiết lập thư mục quyết định kiến trúc [docs/adr/](docs/adr/) và tài liệu ADR đầu tiên `0001-chon-kien-truc-monorepo.md`.
  - Khởi tạo hệ thống quy tắc phát triển AI Agent (`.agent/`) cho cả 4 phân vùng: `client`, `crm`, `server`, `docs`.

---

## [0.1.0] - 2026-10-24

### Added
- Khởi tạo cấu trúc dự án Monorepo Chickie Studio gồm Client (Next.js), CRM (React Vite) và Server (Spring Boot 3 + MySQL).
- Tài liệu mô tả dự án [docs/PROJECT_DESCRIPTION.md](docs/PROJECT_DESCRIPTION.md) và cấu trúc dự án [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).
