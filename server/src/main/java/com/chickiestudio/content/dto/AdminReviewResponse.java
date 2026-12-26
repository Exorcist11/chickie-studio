package com.chickiestudio.content.dto;

import com.chickiestudio.content.entity.ReviewStatus;

public record AdminReviewResponse(
        ReviewResponse review,
        ReviewStatus status,
        String rejectReason,
        String customerPhone,
        Long bookingId,
        Long productId,
        String productName
) {
}
