package com.chickiestudio.promotion.repository;

import com.chickiestudio.promotion.entity.CouponUsage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CouponUsageRepository extends JpaRepository<CouponUsage, Long> {

    boolean existsByCouponIdAndCustomerPhone(Long couponId, String customerPhone);

    Optional<CouponUsage> findByBookingId(Long bookingId);
}
