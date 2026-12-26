package com.chickiestudio.payment.service.impl;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.payment.dto.AssessDamageRequest;
import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.dto.DamageSummaryResponse;
import com.chickiestudio.payment.dto.LateFeeCalculationResponse;
import com.chickiestudio.payment.dto.VoidDamageRequest;
import com.chickiestudio.payment.entity.BookingDamage;
import com.chickiestudio.payment.entity.DamageStatus;
import com.chickiestudio.payment.entity.DamageType;
import com.chickiestudio.payment.mapper.DamageMapper;
import com.chickiestudio.payment.repository.BookingDamageRepository;
import com.chickiestudio.payment.service.DamageAssessmentService;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.repository.ProductItemRepository;
import com.chickiestudio.laundry.service.LaundryMaintenanceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Triển khai dịch vụ thẩm định hư hại và quản lý phụ phí (PAY-003).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DamageAssessmentServiceImpl implements DamageAssessmentService {

    private static final BigDecimal EVIDENCE_THRESHOLD = new BigDecimal("100000");

    private final BookingRepository bookingRepository;
    private final BookingItemRepository bookingItemRepository;
    private final BookingDamageRepository bookingDamageRepository;
    private final ProductItemRepository productItemRepository;
    private final EmailNotificationService emailNotificationService;
    private final DamageMapper damageMapper;
    private final LaundryMaintenanceService laundryService;

    @Override
    @Transactional
    public DamageResponse assessDamage(AssessDamageRequest request, String currentUsername) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + request.getBookingId()));

        // BR-PAY03-01: Chỉ cho phép lập biên bản khi đơn hàng đang thực hiện hoặc trả về
        if (booking.getStatus() == BookingStatus.PENDING ||
                booking.getStatus() == BookingStatus.COMPLETED ||
                booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Chỉ có thể ghi nhận phụ phí / hư hại cho đơn hàng đang thực hiện (DELIVERED, OVERDUE, RETURNED)!");
        }

        // BR-PAY03-02: Bắt buộc ảnh chụp đối chứng với hư hỏng vật lý >= 100.000 đ
        boolean isPhysicalDamage = (request.getDamageType() == DamageType.STAIN_HEAVY ||
                request.getDamageType() == DamageType.TORN_SEAM ||
                request.getDamageType() == DamageType.MAJOR_DAMAGE ||
                request.getDamageType() == DamageType.HARDWARE_DAMAGE);

        if (isPhysicalDamage && request.getFeeAmount().compareTo(EVIDENCE_THRESHOLD) >= 0) {
            if (request.getEvidenceImageUrl() == null || request.getEvidenceImageUrl().trim().isEmpty()) {
                throw new BadRequestException("Khoản bồi thường hư hỏng vật lý từ 100.000 đ trở lên bắt buộc phải có ảnh bằng chứng đối chứng (evidenceImageUrl)!");
            }
        }

        BookingItem bookingItem = null;
        if (request.getBookingItemId() != null) {
            bookingItem = bookingItemRepository.findById(request.getBookingItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món đồ đặt thuê với ID: " + request.getBookingItemId()));

            if (!bookingItem.getBooking().getId().equals(booking.getId())) {
                throw new BadRequestException("Món đồ không thuộc đơn đặt thuê này!");
            }

            // BR-PAY03-07: Cập nhật trạng thái vòng đời món đồ vật lý nếu hợp lệ
            if (bookingItem.getProductItem() != null) {
                ProductItem productItem = bookingItem.getProductItem();
                if (request.getDamageType() == DamageType.STAIN_HEAVY) {
                    if (productItem.getStatus().canTransitionTo(ProductItemStatus.LAUNDRY)) {
                        productItem.setStatus(ProductItemStatus.LAUNDRY);
                        productItemRepository.save(productItem);
                        laundryService.syncWithItemStatus(productItem, currentUsername);
                        log.info("Món đồ vật lý {} ({}) được chuyển sang LAUNDRY do vết ố nặng", productItem.getId(), productItem.getItemCode());
                    }
                } else if (request.getDamageType() == DamageType.TORN_SEAM ||
                        request.getDamageType() == DamageType.MAJOR_DAMAGE ||
                        request.getDamageType() == DamageType.HARDWARE_DAMAGE) {
                    if (productItem.getStatus().canTransitionTo(ProductItemStatus.MAINTENANCE)) {
                        productItem.setStatus(ProductItemStatus.MAINTENANCE);
                        productItemRepository.save(productItem);
                        laundryService.syncWithItemStatus(productItem, currentUsername);
                        log.info("Món đồ vật lý {} ({}) được chuyển sang MAINTENANCE do hư hỏng", productItem.getId(), productItem.getItemCode());
                    }
                }
            }
        }

        String damageCode = generateDamageCode();

        BookingDamage damage = BookingDamage.builder()
                .damageCode(damageCode)
                .booking(booking)
                .bookingItem(bookingItem)
                .damageType(request.getDamageType())
                .feeAmount(request.getFeeAmount())
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .evidenceImageUrl(request.getEvidenceImageUrl() != null ? request.getEvidenceImageUrl().trim() : null)
                .status(DamageStatus.ACTIVE)
                .createdBy(currentUsername)
                .build();

        BookingDamage savedDamage = bookingDamageRepository.save(damage);
        log.info("Ghi nhận biên bản hư hại {} thành công cho đơn {} bởi {}", damageCode, booking.getBookingCode(), currentUsername);

        // Gửi email thông báo biên bản hư hại cho khách hàng bất đồng bộ
        try {
            String itemName = "Trang phục / Thiết bị trong đơn";
            if (bookingItem != null && bookingItem.getVariant() != null && bookingItem.getVariant().getProduct() != null) {
                itemName = bookingItem.getVariant().getProduct().getName();
                if (bookingItem.getVariant().getSize() != null) {
                    itemName += " (Size: " + bookingItem.getVariant().getSize() + ")";
                }
            }
            emailNotificationService.sendDamageAssessed(
                    booking,
                    damageCode,
                    request.getDamageType().name(),
                    request.getFeeAmount(),
                    request.getDescription(),
                    request.getEvidenceImageUrl(),
                    itemName
            );
        } catch (Exception e) {
            log.error("Không thể gửi email thông báo biên bản phụ phí cho đơn {}: {}", booking.getBookingCode(), e.getMessage());
        }

        return damageMapper.toResponse(savedDamage);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DamageResponse> getDamagesByBooking(Long bookingId) {
        if (!bookingRepository.existsById(bookingId)) {
            throw new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + bookingId);
        }
        List<BookingDamage> damages = bookingDamageRepository.findByBookingIdOrderByCreatedAtDesc(bookingId);
        return damageMapper.toResponseList(damages);
    }

    @Override
    @Transactional(readOnly = true)
    public LateFeeCalculationResponse calculateLateFee(Long bookingId, LocalDateTime returnTime) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + bookingId));

        LocalDateTime actualReturn = (returnTime != null) ? returnTime : LocalDateTime.now();
        LocalDate rentalEndDate = booking.getRentalEndDate();
        LocalDate returnDate = actualReturn.toLocalDate();

        long durationDays = ChronoUnit.DAYS.between(booking.getRentalStartDate(), booking.getRentalEndDate()) + 1;
        if (durationDays < 1) durationDays = 1;

        BigDecimal dailyRentalRate = booking.getTotalRentalPrice()
                .divide(BigDecimal.valueOf(durationDays), 2, RoundingMode.HALF_UP);

        long daysLate = 0;
        boolean eligibleForGracePeriod = false;
        BigDecimal suggestedLateFee = BigDecimal.ZERO;
        String explanation;

        if (!returnDate.isAfter(rentalEndDate)) {
            explanation = "Đơn hàng trả đúng hạn hoặc sớm hạn. Không phát sinh phí phạt trễ hạn.";
        } else {
            daysLate = ChronoUnit.DAYS.between(rentalEndDate, returnDate);

            // Thời gian ân hạn: Nếu trả muộn ngày hôm sau nhưng trước 02:00 sáng (ân hạn 2h đêm)
            if (daysLate == 1 && actualReturn.getHour() < 2) {
                eligibleForGracePeriod = true;
                daysLate = 0;
                explanation = "Đơn hàng trả muộn dưới 2 giờ (trong thời gian ân hạn). Miễn phí phạt trễ hạn.";
            } else {
                BigDecimal halfDailyRate = dailyRentalRate.multiply(new BigDecimal("0.5")).setScale(2, RoundingMode.HALF_UP);
                suggestedLateFee = halfDailyRate.multiply(BigDecimal.valueOf(daysLate)).setScale(2, RoundingMode.HALF_UP);
                explanation = String.format("Đơn hàng trễ %d ngày. Đơn giá thuê trung bình: %s đ/ngày. Phí phạt đề xuất: %s đ (50%% giá thuê).",
                        daysLate, dailyRentalRate, suggestedLateFee);
            }
        }

        return LateFeeCalculationResponse.builder()
                .bookingId(booking.getId())
                .bookingCode(booking.getBookingCode())
                .rentalStartDate(booking.getRentalStartDate())
                .rentalEndDate(booking.getRentalEndDate())
                .actualReturnTime(actualReturn)
                .daysLate(daysLate)
                .dailyRentalRate(dailyRentalRate)
                .suggestedLateFee(suggestedLateFee)
                .eligibleForGracePeriod(eligibleForGracePeriod)
                .explanation(explanation)
                .build();
    }

    @Override
    @Transactional
    public DamageResponse voidDamage(Long damageId, VoidDamageRequest request, String currentUsername) {
        BookingDamage damage = bookingDamageRepository.findById(damageId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biên bản hư hại với ID: " + damageId));

        // BR-PAY03-04: Kiểm tra ràng buộc hủy
        if (damage.getStatus() == DamageStatus.VOID) {
            throw new BadRequestException("Biên bản phụ phí này đã bị hủy trước đó!");
        }

        if (damage.getBooking().getStatus() == BookingStatus.COMPLETED) {
            throw new BadRequestException("Không thể hủy biên bản phụ phí của đơn hàng đã hoàn tất (COMPLETED)!");
        }

        damage.setStatus(DamageStatus.VOID);
        damage.setVoidReason(request.getReason().trim());
        damage.setVoidedBy(currentUsername);
        damage.setVoidedAt(LocalDateTime.now());

        BookingDamage savedDamage = bookingDamageRepository.save(damage);
        log.warn("Admin {} đã hủy biên bản hư hại {} với lý do: {}", currentUsername, damage.getDamageCode(), request.getReason());

        return damageMapper.toResponse(savedDamage);
    }

    @Override
    @Transactional(readOnly = true)
    public DamageSummaryResponse getDamageSummary(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + bookingId));

        List<BookingDamage> damages = bookingDamageRepository.findByBookingIdOrderByCreatedAtDesc(bookingId);
        BigDecimal totalActiveDamages = bookingDamageRepository.sumFeeByBookingIdAndStatus(bookingId, DamageStatus.ACTIVE);

        return DamageSummaryResponse.builder()
                .bookingId(booking.getId())
                .bookingCode(booking.getBookingCode())
                .totalActiveDamages(totalActiveDamages)
                .totalDamagesCount(damages.size())
                .damages(damageMapper.toResponseList(damages))
                .build();
    }

    private synchronized String generateDamageCode() {
        String dateStr = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);
        long count = bookingDamageRepository.countByCreatedAtBetween(startOfDay, endOfDay) + 1;
        String damageCode = String.format("DMG-%s-%04d", dateStr, count);
        while (bookingDamageRepository.findByDamageCode(damageCode).isPresent()) {
            count++;
            damageCode = String.format("DMG-%s-%04d", dateStr, count);
        }
        return damageCode;
    }
}
