package com.chickiestudio.product.dto;

import java.math.BigDecimal;

/** Phụ kiện gợi ý; {@code available} là null khi khách chưa chọn ngày thuê. */
public record AccessoryResponse(
        Long id,
        String name,
        String slug,
        BigDecimal rentalPrice,
        BigDecimal depositPrice,
        String thumbnailUrl,
        Boolean available
) {
}
