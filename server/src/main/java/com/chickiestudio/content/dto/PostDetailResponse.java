package com.chickiestudio.content.dto;

import com.chickiestudio.product.dto.ProductListResponse;

import java.util.List;

public record PostDetailResponse(PostSummaryResponse post, String content, List<ProductListResponse> products) {
}
