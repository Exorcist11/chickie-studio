package com.chickiestudio.content.dto;

import com.chickiestudio.content.entity.Hotspot;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record LookbookItemRequest(
        @NotBlank(message = "Vui lòng chọn ảnh") @Size(max = 255) String imageUrl,
        @Size(max = 255) String caption,
        @Size(max = 10, message = "Tối đa 10 điểm ghim trên một ảnh") List<@Valid Hotspot> hotspots,
        Integer sortOrder
) {
}
