package com.chickiestudio.booking.service;

import com.chickiestudio.booking.dto.BookingDraft;
import com.chickiestudio.booking.dto.BookingItemResponse;
import com.chickiestudio.booking.dto.BookingLine;
import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.booking.dto.BookingStatusHistoryResponse;
import com.chickiestudio.booking.dto.BookingTrackingRequest;
import com.chickiestudio.booking.dto.CreateBookingRequest;
import com.chickiestudio.booking.dto.ExtendHoldRequest;
import com.chickiestudio.booking.dto.UpdateBookingStatusRequest;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.entity.BookingStatusHistory;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.booking.repository.BookingSpecification;
import com.chickiestudio.booking.repository.BookingStatusHistoryRepository;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.common.util.PhoneUtils;
import com.chickiestudio.customer.entity.Customer;
import com.chickiestudio.customer.service.CustomerService;
import com.chickiestudio.laundry.service.LaundryMaintenanceService;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductItemRepository;
import com.chickiestudio.product.repository.ProductVariantRepository;
import com.chickiestudio.promotion.dto.CouponApplyResponse;
import com.chickiestudio.setting.service.SystemSettingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.TreeSet;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingService {

    static final String CUSTOMER_ACTOR = "CUSTOMER";
    private static final int MAX_CODE_ATTEMPTS = 10;

    private final BookingRepository bookingRepository;
    private final BookingItemRepository bookingItemRepository;
    private final ProductVariantRepository productVariantRepository;
    private final ProductItemRepository productItemRepository;
    private final BookingStatusHistoryRepository bookingStatusHistoryRepository;
    private final EmailNotificationService emailNotificationService;
    private final BookingAllocationService allocationService;
    private final BookingDiscountService discountService;
    private final CustomerService customerService;
    private final LaundryMaintenanceService laundryService;
    private final SystemSettingService systemSettingService;

    /**
     * Đọc dữ liệu đã commit mới nhất sau khi chờ khóa; với REPEATABLE READ mặc định của MySQL,
     * giao dịch chờ khóa vẫn thấy lịch cũ và có thể đặt trùng (BOK-002).
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse createBooking(CreateBookingRequest request) {
        LocalDate start = request.getRentalStartDate();
        LocalDate end = request.getRentalEndDate();
        allocationService.validateRentalPeriod(start, end);
        int durationDays = BookingAllocationService.durationDays(start, end);
        allocationService.validateMaxRentalDays(durationDays);
        customerService.assertCanBookOnline(request.getCustomerPhone());

        ProductVariant variant = productVariantRepository.findById(request.getVariantId())
                .orElseThrow(() -> new ResourceNotFoundException("Biến thể sản phẩm không tồn tại với id: " + request.getVariantId()));
        Product product = variant.getProduct();
        if (product.getStatus() != ProductStatus.ACTIVE) {
            throw new ConflictException("Sản phẩm '" + product.getName() + "' hiện đang tạm ngưng cho thuê");
        }

        List<BookingLine> lines = new ArrayList<>();
        BookingLine mainLine = toLine(allocationService.allocateItems(variant, start, end, 1).get(0), durationDays);
        lines.add(mainLine);
        for (ProductVariant accessory : findAccessoryVariants(request.getAccessoryProductIds(), start, end)) {
            lines.add(toLine(allocationService.allocateItems(accessory, start, end, 1).get(0), durationDays));
        }

        BigDecimal grossRental = lines.stream().map(BookingLine::rentalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        CouponApplyResponse discount = discountService.calculateOnlineDiscount(request, mainLine.rentalPrice(), grossRental);

        return saveDraft(BookingDraft.builder()
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .customerEmail(request.getCustomerEmail())
                .deliveryMethod(request.getDeliveryMethod())
                .deliveryAddress(request.getDeliveryAddress())
                .rentalStartDate(start)
                .rentalEndDate(end)
                .note(request.getNote())
                .lines(lines)
                .discountAmount(discount.discountAmount())
                .couponCode(discount.code())
                .studentDiscount(request.isStudentDiscount())
                .studentCardImageUrl(request.isStudentDiscount() ? request.getStudentCardImageUrl() : null)
                .initialStatus(BookingStatus.PENDING)
                .createdBy(CUSTOMER_ACTOR)
                .historyNote("Đơn đặt thuê tạo trực tuyến trên website")
                .build());
    }

    /** Ghi đơn đã phân bổ đồ và tính giá; dùng chung cho đơn lẻ, combo và đơn nhóm. */
    @Transactional
    public BookingResponse saveDraft(BookingDraft draft) {
        BigDecimal grossRental = draft.lines().stream().map(BookingLine::rentalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDeposit = draft.lines().stream().map(BookingLine::depositPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal discount = draft.discountAmount() != null ? draft.discountAmount() : BigDecimal.ZERO;
        Customer customer = customerService.findOrCreateCustomer(
                draft.customerName(), draft.customerPhone(), draft.customerEmail(), draft.deliveryAddress());
        // Chỉ đơn chờ cọc mới có hạn giữ chỗ (BOK-007)
        LocalDateTime holdExpiresAt = draft.initialStatus() == BookingStatus.PENDING
                ? LocalDateTime.now().plusMinutes(systemSettingService.getSettings().holdDurationMinutes())
                : null;

        Booking booking = Booking.builder()
                .bookingCode(generateUniqueBookingCode(draft.isGroupOrder()))
                .customerId(customer.getId())
                .customerName(draft.customerName().trim())
                .customerPhone(draft.customerPhone().trim())
                .customerEmail(trimToNull(draft.customerEmail()))
                .deliveryMethod(draft.deliveryMethod() != null ? draft.deliveryMethod() : "PICKUP_STORE")
                .deliveryAddress(trimToNull(draft.deliveryAddress()))
                .rentalStartDate(draft.rentalStartDate())
                .rentalEndDate(draft.rentalEndDate())
                .holdExpiresAt(holdExpiresAt)
                .status(draft.initialStatus())
                .totalRentalPrice(grossRental.subtract(discount))
                .totalDepositPrice(totalDeposit)
                .discountAmount(discount)
                .couponCode(draft.couponCode())
                .isStudentDiscount(draft.studentDiscount())
                .studentCardImageUrl(draft.studentCardImageUrl())
                .comboName(draft.comboName())
                .isGroupOrder(draft.isGroupOrder())
                .groupName(draft.groupName())
                .note(trimToNull(draft.note()))
                .build();

        for (BookingLine line : draft.lines()) {
            booking.getItems().add(BookingItem.builder()
                    .booking(booking)
                    .productItem(line.item())
                    .variant(line.item().getVariant())
                    .rentalStartDate(draft.rentalStartDate())
                    .rentalEndDate(draft.rentalEndDate())
                    .rentalPrice(line.rentalPrice())
                    .depositPrice(line.depositPrice())
                    .memberName(line.memberName())
                    .memberPhone(line.memberPhone())
                    .build());
        }

        Booking savedBooking = bookingRepository.save(booking);
        discountService.recordCouponUsage(savedBooking);
        bookingStatusHistoryRepository.save(BookingStatusHistory.builder()
                .booking(savedBooking)
                .toStatus(draft.initialStatus())
                .changedBy(draft.createdBy())
                .note(draft.historyNote())
                .build());
        log.info("Đã tạo đơn đặt thuê {} gồm {} món đồ", savedBooking.getBookingCode(), draft.lines().size());

        // Kích hoạt gửi email xác nhận đặt lịch tự động nếu khách có nhập email (SET-003 & BOK-001)
        emailNotificationService.sendBookingConfirmation(savedBooking);

        BookingResponse response = mapToResponse(savedBooking);
        return CUSTOMER_ACTOR.equals(draft.createdBy()) ? toPublicResponse(response) : response;
    }

    private BookingLine toLine(ProductItem item, int durationDays) {
        Product product = item.getVariant().getProduct();
        BigDecimal rental = allocationService.calculateRental(product, durationDays);
        return BookingLine.builder()
                .item(item)
                .rentalPrice(rental)
                .depositPrice(allocationService.calculateDeposit(product, rental))
                .build();
    }

    /** Chọn biến thể còn trống cho từng phụ kiện, sắp theo ID để các đơn khóa dữ liệu cùng một thứ tự (CAT-007 BR-02). */
    private List<ProductVariant> findAccessoryVariants(List<Long> productIds, LocalDate start, LocalDate end) {
        if (productIds == null || productIds.isEmpty()) {
            return List.of();
        }
        List<ProductVariant> result = new ArrayList<>();
        for (Long productId : new TreeSet<>(productIds)) {
            List<ProductVariant> variants = productVariantRepository.findByProductId(productId);
            boolean isAccessory = variants.stream().map(ProductVariant::getProduct).anyMatch(accessory ->
                    accessory.getStatus() == ProductStatus.ACTIVE && accessory.getCategory().getType() == CategoryType.ACCESSORY);
            if (!isAccessory) {
                throw new BadRequestException("Phụ kiện thuê kèm không hợp lệ (ID: " + productId + ")");
            }
            result.add(variants.stream()
                    .filter(candidate -> allocationService.countAvailableItems(candidate, start, end) > 0)
                    .findFirst()
                    .orElse(variants.get(0)));
        }
        result.sort(Comparator.comparing(ProductVariant::getId));
        return result;
    }

    @Transactional(readOnly = true)
    public Page<BookingResponse> getBookingsForAdmin(
            BookingStatus status,
            String search,
            LocalDate startDate,
            LocalDate endDate,
            Boolean todayDeliver,
            Boolean todayReturn,
            Boolean overdue,
            Pageable pageable
    ) {
        Specification<Booking> spec = BookingSpecification.filterBookings(
                status, search, startDate, endDate, todayDeliver, todayReturn, overdue
        );
        Page<Booking> page = bookingRepository.findAll(spec, pageable);
        return page.map(this::mapToResponse);
    }

    @Transactional(readOnly = true)
    public BookingResponse getBookingById(Long id) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + id));

        return mapToResponse(booking);
    }

    @Transactional
    public BookingResponse updateBookingStatus(Long id, UpdateBookingStatusRequest request, String changedBy) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + id));

        BookingStatus currentStatus = booking.getStatus();
        BookingStatus targetStatus = request.getStatus();

        if (!currentStatus.canTransitionTo(targetStatus)) {
            throw new BadRequestException(String.format("Không thể chuyển đổi trạng thái đơn thuê từ %s sang %s", currentStatus, targetStatus));
        }

        if (targetStatus == BookingStatus.CANCELLED && (request.getNote() == null || request.getNote().trim().isEmpty())) {
            throw new BadRequestException("Vui lòng cung cấp lý do khi hủy đơn thuê");
        }

        booking.setStatus(targetStatus);

        // BR-02 (BOK-007): Xóa mốc thời gian giữ chỗ khi đơn đã nhận cọc hoặc xác nhận
        if (targetStatus == BookingStatus.CONFIRMED || targetStatus == BookingStatus.DEPOSITED) {
            booking.setHoldExpiresAt(null);
        }
        if (targetStatus == BookingStatus.CANCELLED && currentStatus != BookingStatus.CANCELLED) {
            discountService.releaseCoupon(booking);
        }

        // Đồng bộ trạng thái món đồ thực tế (ProductItem)
        if (booking.getItems() != null) {
            for (BookingItem bi : booking.getItems()) {
                ProductItem item = bi.getProductItem();
                if (item != null) {
                    switch (targetStatus) {
                        case DELIVERED -> {
                            item.setStatus(ProductItemStatus.RENTED);
                            productItemRepository.save(item);
                            log.info("Món đồ #{} chuyển sang trạng thái RENTED", item.getItemCode());
                        }
                        case RETURNED -> {
                            item.setStatus(ProductItemStatus.LAUNDRY);
                            item.setRentalCount(item.getRentalCount() + 1);
                            productItemRepository.save(item);
                            laundryService.syncWithItemStatus(item, changedBy);
                            log.info("Món đồ #{} chuyển sang trạng thái LAUNDRY, rentalCount={}", item.getItemCode(), item.getRentalCount());
                        }
                        case COMPLETED -> {
                            // Đồ còn trong hàng đợi giặt ủi chỉ sẵn sàng sau khi nghiệm thu (CAT-008 BR-04)
                            boolean isLaundryDone = item.getStatus() == ProductItemStatus.LAUNDRY && !laundryService.hasOpenTask(item.getId());
                            if (isLaundryDone || item.getStatus() == ProductItemStatus.RENTED) {
                                item.setStatus(ProductItemStatus.AVAILABLE);
                                productItemRepository.save(item);
                                log.info("Món đồ #{} hoàn tất đơn và chuyển về AVAILABLE", item.getItemCode());
                            }
                        }
                        case CANCELLED -> {
                            if (item.getStatus() == ProductItemStatus.RENTED) {
                                item.setStatus(ProductItemStatus.AVAILABLE);
                                productItemRepository.save(item);
                                log.info("Đơn hủy: Giải phóng món đồ #{} về AVAILABLE", item.getItemCode());
                            }
                        }
                        default -> {}
                    }
                }
            }
        }

        BookingStatusHistory history = BookingStatusHistory.builder()
                .booking(booking)
                .fromStatus(currentStatus)
                .toStatus(targetStatus)
                .changedBy(changedBy != null ? changedBy : "SYSTEM")
                .note(request.getNote())
                .build();
        bookingStatusHistoryRepository.save(history);

        Booking saved = bookingRepository.save(booking);
        log.info("Cập nhật trạng thái đơn thuê ID {} ({}) từ {} sang {} bởi {}",
                saved.getId(), saved.getBookingCode(), currentStatus, targetStatus, changedBy);

        // Kích hoạt gửi email tự động tương ứng theo trạng thái đơn (SET-003)
        emailNotificationService.sendBookingStatusNotification(saved, targetStatus);

        return mapToResponse(saved);
    }

    /**
     * Tự động quét và cập nhật trạng thái các đơn thuê DELIVERED đã quá hạn ngày trả sang OVERDUE (BOK-003).
     *
     * @param currentDate Ngày hiện tại để đối chiếu (mặc định LocalDate.now())
     * @return Số lượng đơn thuê đã được đánh dấu OVERDUE
     */
    @Transactional
    public int markOverdueBookings(LocalDate currentDate) {
        LocalDate dateToCheck = currentDate != null ? currentDate : LocalDate.now();
        List<Booking> overdueBookings = bookingRepository.findByStatusAndRentalEndDateBefore(BookingStatus.DELIVERED, dateToCheck);
        int count = 0;
        for (Booking booking : overdueBookings) {
            booking.setStatus(BookingStatus.OVERDUE);
            BookingStatusHistory history = BookingStatusHistory.builder()
                    .booking(booking)
                    .fromStatus(BookingStatus.DELIVERED)
                    .toStatus(BookingStatus.OVERDUE)
                    .changedBy("SYSTEM")
                    .note("Tự động đánh dấu quá hạn trả đồ (Ngày hẹn trả: " + booking.getRentalEndDate() + ")")
                    .build();
            bookingStatusHistoryRepository.save(history);
            bookingRepository.save(booking);
            count++;
            log.warn("Đơn thuê {} ({}) đã quá ngày trả {}, tự động chuyển trạng thái OVERDUE",
                    booking.getId(), booking.getBookingCode(), booking.getRentalEndDate());
        }
        return count;
    }

    /** Đơn thuê cho website; thông tin nội bộ đã được lược bỏ. */
    @Transactional(readOnly = true)
    public BookingResponse getBookingByCode(String bookingCode) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với mã: " + bookingCode));
        return toPublicResponse(mapToResponse(booking));
    }

    @Transactional(readOnly = true)
    public BookingResponse trackBooking(BookingTrackingRequest request) {
        return toPublicResponse(mapToResponse(findVerifiedBooking(request.getBookingCode(), request.getPhone())));
    }

    /** Tìm đơn theo cặp mã đơn + số điện thoại, dùng cho mọi thao tác tự phục vụ của khách (BOK-005 BR-01). */
    @Transactional(readOnly = true)
    public Booking findVerifiedBooking(String bookingCode, String phone) {
        String code = bookingCode != null ? bookingCode.trim() : "";
        return bookingRepository.findByBookingCode(code)
                .filter(booking -> isPhoneMatching(booking.getCustomerPhone(), phone))
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Không tìm thấy đơn đặt thuê phù hợp. Vui lòng kiểm tra lại mã đơn và số điện thoại"));
    }

    /** Ẩn tên nhân viên và các trường nội bộ trước khi trả về website (BOK-005 BR-02, CUS-002 BR-02). */
    private BookingResponse toPublicResponse(BookingResponse response) {
        response.setStatusHistories(response.getStatusHistories().stream()
                .map(history -> BookingStatusHistoryResponse.builder()
                        .id(history.getId())
                        .fromStatus(history.getFromStatus())
                        .toStatus(history.getToStatus())
                        .changedBy(CUSTOMER_ACTOR.equalsIgnoreCase(history.getChangedBy()) ? CUSTOMER_ACTOR : "CHICKIE_STUDIO")
                        .note(history.getNote())
                        .createdAt(history.getCreatedAt())
                        .build())
                .toList());
        response.setCustomerId(null);
        response.setStudentCardImageUrl(null);
        response.setIsBlacklisted(null);
        response.setBlacklistReason(null);
        return response;
    }

    /** Nhân viên hủy ưu đãi HSSV khi khách không xuất trình được thẻ hợp lệ (CUS-004). */
    @Transactional
    public BookingResponse revokeStudentDiscount(Long id, String username) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + id));
        if (!Boolean.TRUE.equals(booking.getIsStudentDiscount())) {
            throw new BadRequestException("Đơn thuê này không áp dụng ưu đãi học sinh - sinh viên");
        }
        if (booking.getStatus() == BookingStatus.COMPLETED || booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Không thể thay đổi ưu đãi của đơn đã kết thúc");
        }
        BigDecimal discount = booking.getDiscountAmount();
        booking.setTotalRentalPrice(booking.getTotalRentalPrice().add(discount));
        booking.setDiscountAmount(BigDecimal.ZERO);
        booking.setIsStudentDiscount(false);
        bookingStatusHistoryRepository.save(BookingStatusHistory.builder()
                .booking(booking)
                .fromStatus(booking.getStatus())
                .toStatus(booking.getStatus())
                .action("REVOKE_STUDENT_DISCOUNT")
                .changedBy(username)
                .note("Hủy ưu đãi HSSV, cộng lại " + discount.toPlainString() + " đ vào tiền thuê")
                .build());
        return mapToResponse(bookingRepository.save(booking));
    }

    boolean isPhoneMatching(String phone1, String phone2) {
        return PhoneUtils.matches(phone1, phone2);
    }

    private String generateUniqueBookingCode(boolean groupOrder) {
        String date = DateTimeFormatter.ofPattern("yyyyMMdd").format(LocalDate.now());
        String prefix = groupOrder ? "BK-GRP-" + date + "-" : "BK" + date + "-";
        for (int i = 0; i < MAX_CODE_ATTEMPTS; i++) {
            String code = prefix + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT);
            if (!bookingRepository.existsByBookingCode(code)) {
                return code;
            }
        }
        return prefix + System.currentTimeMillis();
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private BookingResponse mapToResponse(Booking booking) {
        List<BookingItemResponse> itemResponses = new ArrayList<>();
        if (booking.getItems() != null) {
            for (BookingItem bi : booking.getItems()) {
                String prodName = bi.getVariant() != null && bi.getVariant().getProduct() != null ?
                        bi.getVariant().getProduct().getName() : "";
                String size = bi.getVariant() != null ? bi.getVariant().getSize() : null;
                String color = bi.getVariant() != null ? bi.getVariant().getColor() : null;
                String itemCode = bi.getProductItem() != null ? bi.getProductItem().getItemCode() : null;
                Long itemId = bi.getProductItem() != null ? bi.getProductItem().getId() : null;
                Long variantId = bi.getVariant() != null ? bi.getVariant().getId() : null;

                itemResponses.add(BookingItemResponse.builder()
                        .id(bi.getId())
                        .productItemId(itemId)
                        .productItemCode(itemCode)
                        .variantId(variantId)
                        .productName(prodName)
                        .variantSize(size)
                        .variantColor(color)
                        .rentalStartDate(bi.getRentalStartDate())
                        .rentalEndDate(bi.getRentalEndDate())
                        .rentalPrice(bi.getRentalPrice())
                        .depositPrice(bi.getDepositPrice())
                        .productId(bi.getVariant() != null && bi.getVariant().getProduct() != null ? bi.getVariant().getProduct().getId() : null)
                        .productSlug(bi.getVariant() != null && bi.getVariant().getProduct() != null ? bi.getVariant().getProduct().getSlug() : null)
                        .memberName(bi.getMemberName())
                        .memberPhone(bi.getMemberPhone())
                        .build());
            }
        }

        List<BookingStatusHistoryResponse> historyResponses = new ArrayList<>();
        if (booking.getId() != null) {
            historyResponses = bookingStatusHistoryRepository
                    .findByBookingIdOrderByCreatedAtDesc(booking.getId())
                    .stream()
                    .map(h -> BookingStatusHistoryResponse.builder()
                            .id(h.getId())
                            .fromStatus(h.getFromStatus())
                            .toStatus(h.getToStatus())
                            .action(h.getAction())
                            .changedBy(h.getChangedBy())
                            .note(h.getNote())
                            .createdAt(h.getCreatedAt())
                            .build())
                    .toList();
        }

        BigDecimal totalAmount = (booking.getTotalRentalPrice() != null ? booking.getTotalRentalPrice() : BigDecimal.ZERO)
                .add(booking.getTotalDepositPrice() != null ? booking.getTotalDepositPrice() : BigDecimal.ZERO);

        List<BookingStatus> nextValidStatuses = booking.getStatus() != null
                ? new ArrayList<>(booking.getStatus().getValidNextStatuses())
                : Collections.emptyList();

        Optional<Customer> customer = customerService.findById(booking.getCustomerId());

        return BookingResponse.builder()
                .customerId(booking.getCustomerId())
                .discountAmount(booking.getDiscountAmount())
                .couponCode(booking.getCouponCode())
                .isStudentDiscount(booking.getIsStudentDiscount())
                .studentCardImageUrl(booking.getStudentCardImageUrl())
                .comboName(booking.getComboName())
                .isGroupOrder(booking.getIsGroupOrder())
                .groupName(booking.getGroupName())
                .isBlacklisted(customer.map(Customer::getIsBlacklisted).orElse(false))
                .blacklistReason(customer.map(Customer::getBlacklistReason).orElse(null))
                .id(booking.getId())
                .bookingCode(booking.getBookingCode())
                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
                .customerEmail(booking.getCustomerEmail())
                .deliveryMethod(booking.getDeliveryMethod())
                .deliveryAddress(booking.getDeliveryAddress())
                .rentalStartDate(booking.getRentalStartDate())
                .rentalEndDate(booking.getRentalEndDate())
                .durationDays(BookingAllocationService.durationDays(booking.getRentalStartDate(), booking.getRentalEndDate()))
                .holdExpiresAt(booking.getHoldExpiresAt())
                .extensionCount(booking.getExtensionCount())
                .status(booking.getStatus())
                .totalRentalPrice(booking.getTotalRentalPrice())
                .totalDepositPrice(booking.getTotalDepositPrice())
                .totalAmount(totalAmount)
                .note(booking.getNote())
                .createdAt(booking.getCreatedAt())
                .items(itemResponses)
                .statusHistories(historyResponses)
                .nextValidStatuses(nextValidStatuses)
                .build();
    }

    /**
     * Gia hạn thêm thời gian giữ chỗ cọc cho đơn thuê PENDING (BOK-007, BR-04).
     */
    @Transactional
    public BookingResponse extendHold(Long id, ExtendHoldRequest request, String username) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + id));

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Chỉ có thể gia hạn thời gian giữ chỗ cho đơn thuê ở trạng thái PENDING");
        }

        int currentCount = booking.getExtensionCount() != null ? booking.getExtensionCount() : 0;
        if (currentCount >= 3) {
            throw new BadRequestException("Đơn hàng này đã vượt quá số lần cho phép gia hạn cọc (tối đa 3 lần)");
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime currentExpiry = booking.getHoldExpiresAt() != null ? booking.getHoldExpiresAt() : now;
        LocalDateTime baseTime = currentExpiry.isAfter(now) ? currentExpiry : now;
        LocalDateTime newExpiry = baseTime.plusMinutes(request.getAdditionalMinutes());

        booking.setHoldExpiresAt(newExpiry);
        booking.setExtensionCount(currentCount + 1);

        BookingStatusHistory history = BookingStatusHistory.builder()
                .booking(booking)
                .fromStatus(BookingStatus.PENDING)
                .toStatus(BookingStatus.PENDING)
                .action("EXTEND_HOLD")
                .changedBy(username != null ? username : "STAFF")
                .note(String.format("Gia hạn thêm %d phút: %s", request.getAdditionalMinutes(), request.getReason().trim()))
                .build();
        bookingStatusHistoryRepository.save(history);
        Booking savedBooking = bookingRepository.save(booking);

        log.info("Nhân viên {} đã gia hạn đơn {} thêm {} phút (Lần {}/3, Hạn mới: {})",
                username, booking.getBookingCode(), request.getAdditionalMinutes(), booking.getExtensionCount(), newExpiry);

        return mapToResponse(savedBooking);
    }

    /**
     * Quét và tự động giải phóng các đơn thuê PENDING đã quá thời hạn giữ chỗ hold_expires_at (BOK-007, BR-03, BR-05, BR-07).
     */
    @Transactional
    public int releaseExpiredHoldBookings(LocalDateTime now) {
        LocalDateTime threshold = now != null ? now : LocalDateTime.now();
        List<Booking> expiredBookings = bookingRepository.findByStatusAndHoldExpiresAtLessThanEqual(BookingStatus.PENDING, threshold);
        if (expiredBookings.isEmpty()) {
            return 0;
        }

        int releasedCount = 0;
        for (Booking booking : expiredBookings) {
            booking.setStatus(BookingStatus.CANCELLED);
            String cancelNote = "Hệ thống tự động hủy do quá hạn đặt cọc";
            booking.setNote(booking.getNote() != null && !booking.getNote().isBlank()
                    ? booking.getNote() + " | [" + cancelNote + "]"
                    : cancelNote);

            BookingStatusHistory history = BookingStatusHistory.builder()
                    .booking(booking)
                    .fromStatus(BookingStatus.PENDING)
                    .toStatus(BookingStatus.CANCELLED)
                    .action("AUTO_CANCEL_EXPIRED_HOLD")
                    .changedBy("SYSTEM")
                    .note(cancelNote)
                    .build();
            bookingStatusHistoryRepository.save(history);
            bookingRepository.save(booking);
            discountService.releaseCoupon(booking);

            // Bắn email thông báo hủy giữ chỗ bất đồng bộ
            try {
                emailNotificationService.sendBookingExpired(booking);
            } catch (Exception e) {
                log.error("Không thể gửi email thông báo hết hạn giữ chỗ cho đơn {}: {}", booking.getBookingCode(), e.getMessage());
            }

            releasedCount++;
            log.info("Background Scheduler: Đã tự động giải phóng đơn quá hạn cọc {} (Mã: {})",
                    booking.getId(), booking.getBookingCode());
        }
        return releasedCount;
    }

    /** Số ngày đệm theo loại sản phẩm, lấy từ cấu hình hệ thống (BR-01, BOK-002, SET-001). */
    public int calculateBufferDays(Product product) {
        return allocationService.calculateBufferDays(product);
    }

    public boolean isIntervalOverlappingWithBuffer(
            LocalDate startA, LocalDate endA,
            LocalDate startB, LocalDate endB,
            int bufferDays
    ) {
        return allocationService.isOverlapping(startA, endA, startB, endB, bufferDays);
    }
}
