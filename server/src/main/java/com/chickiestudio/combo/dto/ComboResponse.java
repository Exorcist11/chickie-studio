package com.chickiestudio.combo.dto;

import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.product.dto.ProductVariantResponse;
import lombok.Builder;

import java.math.BigDecimal;
import java.util.List;

@Builder
public record ComboResponse(
        Long id,
        String name,
        String slug,
        String description,
        String imageUrl,
        BigDecimal rentalPrice,
        BigDecimal depositPrice,
        BigDecimal originalPrice,
        BigDecimal savings,
        int itemsCount,
        Boolean isActive,
        List<ComboProductResponse> products
) {
    public record ComboProductResponse(
            Long id,
            String name,
            String slug,
            CategoryType categoryType,
            BigDecimal rentalPrice,
            String thumbnailUrl,
            List<ProductVariantResponse> variants
    ) {
    }
}
