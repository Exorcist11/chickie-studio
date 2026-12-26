package com.chickiestudio.promotion.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateCouponStatusRequest(@NotNull(message = "Vui lòng chọn trạng thái") Boolean isActive) {
}
