package com.chickiestudio.content.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.service.BookingService;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.content.dto.AdminReviewResponse;
import com.chickiestudio.content.dto.CreateReviewRequest;
import com.chickiestudio.content.dto.ModerateReviewRequest;
import com.chickiestudio.content.dto.ProductReviewsResponse;
import com.chickiestudio.content.dto.ReviewResponse;
import com.chickiestudio.content.entity.Review;
import com.chickiestudio.content.entity.ReviewStatus;
import com.chickiestudio.content.mapper.ContentMapper;
import com.chickiestudio.content.repository.ReviewRepository;
import com.chickiestudio.content.repository.ReviewRepository.RatingSummary;
import com.chickiestudio.product.entity.Product;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Thu thập, kiểm duyệt và hiển thị đánh giá (CNT-006). */
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingService bookingService;
    private final ContentMapper contentMapper;

    /** Chỉ khách có đơn đã hoàn tất mới được đánh giá, mỗi đơn một lần (BR-01). */
    @Transactional
    public ReviewResponse createReview(CreateReviewRequest request) {
        Booking booking = bookingService.findVerifiedBooking(request.bookingCode(), request.phone());
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new BadRequestException("Bạn chỉ có thể đánh giá sau khi đơn thuê đã hoàn tất");
        }
        if (reviewRepository.existsByBookingId(booking.getId())) {
            throw new ConflictException("Đơn thuê này đã được đánh giá");
        }
        Product product = booking.getItems().stream()
                .map(item -> item.getVariant().getProduct())
                .filter(candidate -> request.productId() == null || candidate.getId().equals(request.productId()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Sản phẩm không thuộc đơn thuê này"));
        Review review = reviewRepository.save(Review.builder()
                .product(product)
                .bookingId(booking.getId())
                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
                .rating(request.rating())
                .comment(request.comment().trim())
                .images(request.images())
                .build());
        return contentMapper.toReviewResponse(review);
    }

    @Transactional(readOnly = true)
    public ProductReviewsResponse getProductReviews(Long productId) {
        RatingSummary summary = reviewRepository.summarize(productId);
        double average = summary.getAverage() == null ? 0 : Math.round(summary.getAverage() * 10) / 10.0;
        List<ReviewResponse> reviews = reviewRepository
                .findByProductIdAndStatusOrderByIsPinnedDescCreatedAtDesc(productId, ReviewStatus.APPROVED).stream()
                .map(contentMapper::toReviewResponse).toList();
        return new ProductReviewsResponse(average, summary.getTotal(), reviews);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> getPinnedReviews() {
        return reviewRepository.findTop6ByStatusAndIsPinnedTrueOrderByCreatedAtDesc(ReviewStatus.APPROVED).stream()
                .map(contentMapper::toReviewResponse).toList();
    }

    @Transactional(readOnly = true)
    public Page<AdminReviewResponse> getReviews(ReviewStatus status, Pageable pageable) {
        return reviewRepository.findByOptionalStatus(status, pageable).map(this::toAdminResponse);
    }

    @Transactional
    public AdminReviewResponse moderateReview(Long id, ModerateReviewRequest request) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá với ID: " + id));
        boolean isRejected = request.status() == ReviewStatus.REJECTED;
        if (isRejected && (request.rejectReason() == null || request.rejectReason().isBlank())) {
            throw new BadRequestException("Vui lòng nhập lý do từ chối đánh giá");
        }
        review.setStatus(request.status());
        review.setRejectReason(isRejected ? request.rejectReason().trim() : null);
        review.setAdminReply(request.adminReply() == null || request.adminReply().isBlank() ? null : request.adminReply().trim());
        review.setIsPinned(request.status() == ReviewStatus.APPROVED && Boolean.TRUE.equals(request.isPinned()));
        return toAdminResponse(reviewRepository.save(review));
    }

    private AdminReviewResponse toAdminResponse(Review review) {
        return new AdminReviewResponse(contentMapper.toReviewResponse(review), review.getStatus(), review.getRejectReason(),
                review.getCustomerPhone(), review.getBookingId(), review.getProduct().getId(), review.getProduct().getName());
    }
}
