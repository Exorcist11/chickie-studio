package com.chickiestudio.report.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** {@code lastRentedDate} là null khi sản phẩm chưa từng được thuê. */
public record DeadStockResponse(
        Long productId,
        String productName,
        String categoryName,
        String thumbnailUrl,
        BigDecimal rentalPrice,
        long itemCount,
        LocalDate lastRentedDate,
        long idleDays
) {
}
