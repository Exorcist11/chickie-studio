package com.chickiestudio.content.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.content.dto.CreateReviewRequest;
import com.chickiestudio.content.dto.ProductReviewsResponse;
import com.chickiestudio.content.dto.ReviewResponse;
import com.chickiestudio.content.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicReviewController {

    private final ReviewService reviewService;

    @GetMapping("/products/{id}/reviews")
    public ResponseEntity<ApiResponse<ProductReviewsResponse>> getProductReviews(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(reviewService.getProductReviews(id)));
    }

    @PostMapping("/reviews")
    public ResponseEntity<ApiResponse<ReviewResponse>> createReview(@Valid @RequestBody CreateReviewRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Cảm ơn bạn đã gửi đánh giá", reviewService.createReview(request)));
    }
}
