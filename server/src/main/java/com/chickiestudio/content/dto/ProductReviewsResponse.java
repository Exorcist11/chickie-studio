package com.chickiestudio.content.dto;

import java.util.List;

public record ProductReviewsResponse(double averageRating, long totalReviews, List<ReviewResponse> reviews) {
}
