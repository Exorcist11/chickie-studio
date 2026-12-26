package com.chickiestudio.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record BannerRequest(
        @NotBlank(message = "Tiêu đề banner không được để trống") @Size(max = 150) String title,
        @Size(max = 255) String subtitle,
        @NotBlank(message = "Vui lòng chọn ảnh cho máy tính") @Size(max = 255) String desktopImageUrl,
        @Size(max = 255) String mobileImageUrl,
        @Size(max = 50) String ctaText,
        @Pattern(regexp = "^(/.*|https?://.*)?$", message = "Đường dẫn phải bắt đầu bằng / hoặc http(s)://") @Size(max = 255) String ctaLink,
        Integer sortOrder,
        Boolean isActive,
        LocalDateTime startDate,
        LocalDateTime endDate
) {
}
