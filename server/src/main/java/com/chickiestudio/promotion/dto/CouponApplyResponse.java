package com.chickiestudio.promotion.dto;

import java.math.BigDecimal;

public record CouponApplyResponse(String code, BigDecimal discountAmount, BigDecimal finalAmount) {
}
