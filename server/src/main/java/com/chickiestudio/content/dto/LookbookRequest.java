package com.chickiestudio.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record LookbookRequest(
        @NotBlank(message = "Tên bộ sưu tập không được để trống") @Size(max = 150) String title,
        @Size(max = 150) String slug,
        @NotBlank(message = "Vui lòng chọn ảnh bìa") @Size(max = 255) String coverImageUrl,
        @Size(max = 5000) String description,
        @Pattern(regexp = "^(SPRING|SUMMER|AUTUMN|WINTER|GRADUATION)?$", message = "Mùa không hợp lệ") String season,
        Boolean isActive
) {
}
