package com.chickiestudio.payment.repository;

import com.chickiestudio.payment.entity.Payment;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.PaymentStatus;
import com.chickiestudio.payment.entity.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByBookingIdOrderByCreatedAtDesc(Long bookingId);

    Optional<Payment> findByPaymentCode(String paymentCode);

    boolean existsByPaymentMethodAndBankTransactionId(PaymentMethod paymentMethod, String bankTransactionId);

    @Query("SELECT COALESCE(SUM(p.amount), 0.00) FROM Payment p " +
            "WHERE p.booking.id = :bookingId " +
            "AND p.transactionType = :transactionType " +
            "AND p.status = :status")
    BigDecimal sumAmountByBookingIdAndTransactionTypeAndStatus(
            @Param("bookingId") Long bookingId,
            @Param("transactionType") TransactionType transactionType,
            @Param("status") PaymentStatus status
    );

    @Query("SELECT COUNT(p) FROM Payment p WHERE p.createdAt >= :startOfDay AND p.createdAt < :endOfDay")
    long countByCreatedAtBetween(
            @Param("startOfDay") LocalDateTime startOfDay,
            @Param("endOfDay") LocalDateTime endOfDay
    );
}
