package com.chickiestudio.content.dto;

import java.math.BigDecimal;
import java.util.List;

public record LookbookResponse(
        Long id,
        String title,
        String slug,
        String coverImageUrl,
        String description,
        String season,
        Boolean isActive,
        int itemCount,
        List<LookbookItemResponse> items
) {
    public record LookbookItemResponse(Long id, String imageUrl, String caption, Integer sortOrder, List<HotspotResponse> hotspots) {
    }

    public record HotspotResponse(
            double x, double y, Long productId, String productName, String productSlug, String thumbnailUrl, BigDecimal rentalPrice) {
    }
}
