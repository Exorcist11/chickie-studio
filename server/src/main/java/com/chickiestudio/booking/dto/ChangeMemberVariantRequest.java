package com.chickiestudio.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ChangeMemberVariantRequest(
        @NotNull(message = "Vui lòng chọn size mới") Long variantId,
        @NotBlank(message = "Vui lòng nhập lý do đổi size") @Size(max = 255) String reason
) {
}
