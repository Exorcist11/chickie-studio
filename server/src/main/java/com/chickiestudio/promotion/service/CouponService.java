package com.chickiestudio.promotion.service;

import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.common.util.PhoneUtils;
import com.chickiestudio.promotion.dto.ApplyCouponRequest;
import com.chickiestudio.promotion.dto.CouponApplyResponse;
import com.chickiestudio.promotion.dto.CouponResponse;
import com.chickiestudio.promotion.dto.CreateCouponRequest;
import com.chickiestudio.promotion.entity.Coupon;
import com.chickiestudio.promotion.entity.CouponUsage;
import com.chickiestudio.promotion.entity.DiscountType;
import com.chickiestudio.promotion.mapper.CouponMapper;
import com.chickiestudio.promotion.repository.CouponRepository;
import com.chickiestudio.promotion.repository.CouponUsageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

/** Quản lý và áp dụng mã giảm giá (CUS-003). */
@Slf4j
@Service
@RequiredArgsConstructor
public class CouponService {

    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    private final CouponRepository couponRepository;
    private final CouponUsageRepository couponUsageRepository;
    private final CouponMapper couponMapper;

    @Transactional(readOnly = true)
    public List<CouponResponse> getCoupons() {
        return couponMapper.toResponses(couponRepository.findAllByOrderByCreatedAtDesc());
    }

    @Transactional
    public CouponResponse createCoupon(CreateCouponRequest request) {
        String code = normalizeCode(request.code());
        if (couponRepository.existsByCode(code)) {
            throw new ConflictException("Mã giảm giá " + code + " đã tồn tại");
        }
        if (!request.endDate().isAfter(request.startDate())) {
            throw new BadRequestException("Ngày kết thúc phải sau ngày bắt đầu");
        }
        if (request.discountType() == DiscountType.PERCENTAGE && request.discountValue().compareTo(ONE_HUNDRED) > 0) {
            throw new BadRequestException("Mức giảm theo phần trăm không được vượt quá 100%");
        }
        Coupon coupon = Coupon.builder()
                .code(code)
                .discountType(request.discountType())
                .discountValue(request.discountValue())
                .maxDiscountAmount(request.maxDiscountAmount())
                .minOrderAmount(request.minOrderAmount() != null ? request.minOrderAmount() : BigDecimal.ZERO)
                .usageLimit(request.usageLimit())
                .startDate(request.startDate())
                .endDate(request.endDate())
                .build();
        return couponMapper.toResponse(couponRepository.save(coupon));
    }

    @Transactional
    public CouponResponse updateStatus(Long id, boolean active) {
        Coupon coupon = couponRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã giảm giá với ID: " + id));
        coupon.setIsActive(active);
        return couponMapper.toResponse(couponRepository.save(coupon));
    }

    /** Xem trước mức giảm; số tiền chính thức được tính lại từ đơn khi tạo đơn. */
    @Transactional(readOnly = true)
    public CouponApplyResponse previewCoupon(ApplyCouponRequest request) {
        Coupon coupon = couponRepository.findByCode(normalizeCode(request.code())).orElseThrow(CouponService::notFound);
        BigDecimal discount = validateAndCalculate(coupon, request.orderAmount(), request.customerPhone());
        return new CouponApplyResponse(coupon.getCode(), discount, request.orderAmount().subtract(discount));
    }

    /** Khóa mã, kiểm tra điều kiện và tính số tiền giảm trong giao dịch tạo đơn. */
    @Transactional
    public CouponApplyResponse reserveCoupon(String code, BigDecimal rentalAmount, String customerPhone) {
        Coupon coupon = couponRepository.findByCodeForUpdate(normalizeCode(code)).orElseThrow(CouponService::notFound);
        BigDecimal discount = validateAndCalculate(coupon, rentalAmount, customerPhone);
        coupon.setUsedCount(coupon.getUsedCount() + 1);
        couponRepository.save(coupon);
        return new CouponApplyResponse(coupon.getCode(), discount, rentalAmount.subtract(discount));
    }

    /** Tính lại mức giảm của đơn đã dùng mã; không xét lại hạn dùng vì khách đã được chấp nhận. */
    @Transactional(readOnly = true)
    public BigDecimal recalculateDiscount(String code, BigDecimal newRentalAmount, BigDecimal currentDiscount) {
        return couponRepository.findByCode(normalizeCode(code))
                .map(coupon -> calculateDiscount(coupon, newRentalAmount))
                .orElse(currentDiscount.min(newRentalAmount));
    }

    @Transactional
    public void recordUsage(String code, Long bookingId, String customerPhone) {
        Coupon coupon = couponRepository.findByCode(normalizeCode(code)).orElseThrow(CouponService::notFound);
        couponUsageRepository.save(CouponUsage.builder()
                .couponId(coupon.getId())
                .bookingId(bookingId)
                .customerPhone(PhoneUtils.normalize(customerPhone))
                .build());
    }

    /** Trả lại lượt dùng khi đơn bị hủy hoặc hết hạn giữ chỗ. */
    @Transactional
    public void releaseUsage(Long bookingId) {
        couponUsageRepository.findByBookingId(bookingId).ifPresent(usage -> {
            couponRepository.findByIdForUpdate(usage.getCouponId()).ifPresent(coupon -> {
                coupon.setUsedCount(Math.max(0, coupon.getUsedCount() - 1));
                couponRepository.save(coupon);
            });
            couponUsageRepository.delete(usage);
            log.info("Đã trả lại lượt dùng mã giảm giá của đơn #{}", bookingId);
        });
    }

    private BigDecimal validateAndCalculate(Coupon coupon, BigDecimal orderAmount, String customerPhone) {
        LocalDateTime now = LocalDateTime.now();
        if (!Boolean.TRUE.equals(coupon.getIsActive())) {
            throw new BadRequestException("Mã giảm giá đang tạm dừng");
        }
        if (now.isBefore(coupon.getStartDate())) {
            throw new BadRequestException("Mã giảm giá chưa đến thời gian áp dụng");
        }
        if (now.isAfter(coupon.getEndDate())) {
            throw new BadRequestException("Mã đã hết hạn hiệu lực");
        }
        if (coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw new BadRequestException("Mã giảm giá đã hết lượt sử dụng");
        }
        if (orderAmount.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new BadRequestException(String.format(Locale.GERMANY,
                    "Đơn hàng cần đạt tối thiểu %,dđ để sử dụng mã này", coupon.getMinOrderAmount().longValue()));
        }
        if (customerPhone != null
                && couponUsageRepository.existsByCouponIdAndCustomerPhone(coupon.getId(), PhoneUtils.normalize(customerPhone))) {
            throw new BadRequestException("Số điện thoại này đã sử dụng mã giảm giá trước đó");
        }
        return calculateDiscount(coupon, orderAmount);
    }

    private static BigDecimal calculateDiscount(Coupon coupon, BigDecimal orderAmount) {
        BigDecimal discount = coupon.getDiscountValue();
        if (coupon.getDiscountType() == DiscountType.PERCENTAGE) {
            discount = orderAmount.multiply(coupon.getDiscountValue()).divide(ONE_HUNDRED, 0, RoundingMode.HALF_UP);
        }
        if (coupon.getMaxDiscountAmount() != null) {
            discount = discount.min(coupon.getMaxDiscountAmount());
        }
        return discount.min(orderAmount);
    }

    private static String normalizeCode(String code) {
        return code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
    }

    private static ResourceNotFoundException notFound() {
        return new ResourceNotFoundException("Mã giảm giá không tồn tại");
    }
}
