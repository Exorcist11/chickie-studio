package com.chickiestudio.content.repository;

import com.chickiestudio.content.entity.Review;
import com.chickiestudio.content.entity.ReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    interface RatingSummary {
        Double getAverage();

        long getTotal();
    }

    boolean existsByBookingId(Long bookingId);

    List<Review> findByProductIdAndStatusOrderByIsPinnedDescCreatedAtDesc(Long productId, ReviewStatus status);

    List<Review> findTop6ByStatusAndIsPinnedTrueOrderByCreatedAtDesc(ReviewStatus status);

    @Query("SELECT r FROM Review r JOIN FETCH r.product WHERE (:status IS NULL OR r.status = :status)")
    Page<Review> findByOptionalStatus(@Param("status") ReviewStatus status, Pageable pageable);

    @Query("SELECT AVG(r.rating) AS average, COUNT(r) AS total FROM Review r " +
           "WHERE r.product.id = :productId AND r.status = com.chickiestudio.content.entity.ReviewStatus.APPROVED")
    RatingSummary summarize(@Param("productId") Long productId);
}
