package com.chickiestudio.payment.repository;

import com.chickiestudio.payment.entity.BookingDamage;
import com.chickiestudio.payment.entity.DamageStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository thao tác dữ liệu biên bản hư hỏng và phụ phí đơn đặt thuê (PAY-003).
 */
@Repository
public interface BookingDamageRepository extends JpaRepository<BookingDamage, Long> {

    List<BookingDamage> findByBookingIdOrderByCreatedAtDesc(Long bookingId);

    List<BookingDamage> findByBookingIdAndStatus(Long bookingId, DamageStatus status);

    Optional<BookingDamage> findByDamageCode(String damageCode);

    boolean existsByDamageCode(String damageCode);

    @Query("SELECT COALESCE(SUM(d.feeAmount), 0) FROM BookingDamage d WHERE d.booking.id = :bookingId AND d.status = :status")
    BigDecimal sumFeeByBookingIdAndStatus(@Param("bookingId") Long bookingId, @Param("status") DamageStatus status);

    List<BookingDamage> findByBookingItemId(Long bookingItemId);

    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);
}
