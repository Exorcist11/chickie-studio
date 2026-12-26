package com.chickiestudio.promotion.dto;

import com.chickiestudio.promotion.entity.DiscountType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CouponResponse(
        Long id,
        String code,
        DiscountType discountType,
        BigDecimal discountValue,
        BigDecimal maxDiscountAmount,
        BigDecimal minOrderAmount,
        Integer usageLimit,
        Integer usedCount,
        LocalDateTime startDate,
        LocalDateTime endDate,
        Boolean isActive
) {
}
