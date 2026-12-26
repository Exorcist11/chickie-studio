package com.chickiestudio.content.dto;

import java.time.LocalDateTime;

public record BannerResponse(
        Long id,
        String title,
        String subtitle,
        String desktopImageUrl,
        String mobileImageUrl,
        String ctaText,
        String ctaLink,
        Integer sortOrder,
        Boolean isActive,
        LocalDateTime startDate,
        LocalDateTime endDate
) {
}
