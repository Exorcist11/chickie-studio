package com.chickiestudio.report.dto;

import java.math.BigDecimal;

public record TopProductResponse(
        Long productId,
        String productName,
        String categoryName,
        String thumbnailUrl,
        long rentalCount,
        BigDecimal revenue,
        double utilizationPercent
) {
}
