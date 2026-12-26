package com.chickiestudio.booking.service;

import com.chickiestudio.booking.dto.CreateBookingRequest;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.promotion.dto.CouponApplyResponse;
import com.chickiestudio.promotion.service.CouponService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Tính mã giảm giá và ưu đãi HSSV; hai ưu đãi không cộng dồn (CUS-003, CUS-004). */
@Service
@RequiredArgsConstructor
public class BookingDiscountService {

    private static final BigDecimal STUDENT_DISCOUNT_RATE = new BigDecimal("0.10");

    private final CouponService couponService;

    /**
     * @param mainRental tiền thuê của món chính; ưu đãi HSSV chỉ áp dụng cho 1 bộ đồ (CUS-004 BR-01)
     * @param totalRental tiền thuê của toàn đơn, làm cơ sở cho mã giảm giá
     */
    public CouponApplyResponse calculateOnlineDiscount(CreateBookingRequest request, BigDecimal mainRental, BigDecimal totalRental) {
        boolean hasCoupon = request.getCouponCode() != null && !request.getCouponCode().isBlank();
        if (request.isStudentDiscount()) {
            if (hasCoupon) {
                throw new BadRequestException("Ưu đãi học sinh - sinh viên không áp dụng cùng mã giảm giá khác");
            }
            if (request.getStudentCardImageUrl() == null || request.getStudentCardImageUrl().isBlank()) {
                throw new BadRequestException("Vui lòng tải ảnh thẻ học sinh - sinh viên để nhận ưu đãi");
            }
            BigDecimal discount = mainRental.multiply(STUDENT_DISCOUNT_RATE).setScale(0, RoundingMode.HALF_UP);
            return new CouponApplyResponse(null, discount, totalRental.subtract(discount));
        }
        if (hasCoupon) {
            return couponService.reserveCoupon(request.getCouponCode(), totalRental, request.getCustomerPhone());
        }
        return new CouponApplyResponse(null, BigDecimal.ZERO, totalRental);
    }

    /** Tính lại mức giảm khi dời ngày làm thay đổi tiền thuê gốc. */
    public BigDecimal recalculateDiscount(Booking booking, BigDecimal oldGross, BigDecimal newGross) {
        BigDecimal discount = booking.getDiscountAmount();
        if (discount == null || discount.signum() == 0 || oldGross.signum() == 0) {
            return BigDecimal.ZERO;
        }
        if (booking.getCouponCode() != null) {
            return couponService.recalculateDiscount(booking.getCouponCode(), newGross, discount);
        }
        return discount.multiply(newGross).divide(oldGross, 0, RoundingMode.HALF_UP);
    }

    public void releaseCoupon(Booking booking) {
        if (booking.getCouponCode() != null) {
            couponService.releaseUsage(booking.getId());
        }
    }

    public void recordCouponUsage(Booking booking) {
        if (booking.getCouponCode() != null) {
            couponService.recordUsage(booking.getCouponCode(), booking.getId(), booking.getCustomerPhone());
        }
    }
}
