package com.chickiestudio.content.entity;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

/** Điểm ghim sản phẩm, tọa độ theo phần trăm kích thước ảnh (CNT-005 BR-01). */
public record Hotspot(
        @NotNull @DecimalMin(value = "0", message = "Tọa độ phải từ 0 đến 100") @DecimalMax(value = "100", message = "Tọa độ phải từ 0 đến 100") Double x,
        @NotNull @DecimalMin(value = "0", message = "Tọa độ phải từ 0 đến 100") @DecimalMax(value = "100", message = "Tọa độ phải từ 0 đến 100") Double y,
        @NotNull(message = "Điểm ghim phải gắn với một sản phẩm") Long productId
) {
}
