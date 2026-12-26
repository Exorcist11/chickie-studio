package com.chickiestudio.promotion.dto;

import com.chickiestudio.common.util.PhoneUtils;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record ApplyCouponRequest(
        @NotBlank(message = "Vui lòng nhập mã giảm giá") String code,
        @NotNull @Positive(message = "Giá trị đơn không hợp lệ") BigDecimal orderAmount,
        @Pattern(regexp = PhoneUtils.PHONE_REGEX, message = PhoneUtils.PHONE_MESSAGE) String customerPhone
) {
}
