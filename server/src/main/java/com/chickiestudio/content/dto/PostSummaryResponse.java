package com.chickiestudio.content.dto;

import com.chickiestudio.content.entity.PostStatus;

import java.time.LocalDateTime;

public record PostSummaryResponse(
        Long id,
        String title,
        String slug,
        String thumbnailUrl,
        String summary,
        PostStatus status,
        Integer viewsCount,
        String authorName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
