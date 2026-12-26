package com.chickiestudio.promotion.dto;

import com.chickiestudio.promotion.entity.DiscountType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CreateCouponRequest(
        @NotBlank(message = "Mã giảm giá không được để trống")
        @Pattern(regexp = "^[A-Za-z0-9_-]{3,50}$", message = "Mã giảm giá gồm 3-50 ký tự chữ, số, gạch ngang hoặc gạch dưới")
        String code,
        @NotNull(message = "Vui lòng chọn hình thức giảm giá") DiscountType discountType,
        @NotNull(message = "Vui lòng nhập mức giảm") @Positive(message = "Mức giảm phải lớn hơn 0") BigDecimal discountValue,
        @Positive(message = "Mức giảm tối đa phải lớn hơn 0") BigDecimal maxDiscountAmount,
        @PositiveOrZero(message = "Giá trị đơn tối thiểu không được âm") BigDecimal minOrderAmount,
        @NotNull(message = "Vui lòng nhập giới hạn lượt dùng") @Min(value = 1, message = "Giới hạn lượt dùng tối thiểu là 1") Integer usageLimit,
        @NotNull(message = "Vui lòng chọn ngày bắt đầu") LocalDateTime startDate,
        @NotNull(message = "Vui lòng chọn ngày kết thúc") LocalDateTime endDate
) {
}
