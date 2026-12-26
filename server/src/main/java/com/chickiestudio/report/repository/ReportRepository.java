package com.chickiestudio.report.repository;

import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.payment.entity.Payment;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.TransactionType;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

/** Truy vấn tổng hợp chỉ đọc; số liệu tiền luôn loại phiếu VOID (RPT-002 BR-03). */
public interface ReportRepository extends Repository<Payment, Long> {

    interface MethodTotal {
        TransactionType getType();

        PaymentMethod getMethod();

        BigDecimal getAmount();
    }

    interface DailyTotal {
        LocalDate getDay();

        TransactionType getType();

        BigDecimal getAmount();
    }

    interface DailyCount {
        LocalDate getDay();

        long getTotal();
    }

    interface BookingPaid {
        Long getBookingId();

        BigDecimal getAmount();
    }

    interface ItemCount {
        Long getProductId();

        long getTotal();
    }

    interface LastRental {
        Long getProductId();

        LocalDate getLastDate();
    }

    @Query("SELECT p.transactionType AS type, p.paymentMethod AS method, SUM(p.amount) AS amount FROM Payment p " +
           "WHERE p.status = com.chickiestudio.payment.entity.PaymentStatus.SUCCESS " +
           "AND p.createdAt >= :from AND p.createdAt < :to GROUP BY p.transactionType, p.paymentMethod")
    List<MethodTotal> sumByTypeAndMethod(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("SELECT CAST(p.createdAt AS LocalDate) AS day, p.transactionType AS type, SUM(p.amount) AS amount FROM Payment p " +
           "WHERE p.status = com.chickiestudio.payment.entity.PaymentStatus.SUCCESS " +
           "AND p.createdAt >= :from AND p.createdAt < :to GROUP BY CAST(p.createdAt AS LocalDate), p.transactionType")
    List<DailyTotal> sumByDay(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    /** Đơn hoàn tất tính theo ngày chuyển sang COMPLETED; bỏ đơn đã bị lùi trạng thái. */
    @Query("SELECT CAST(h.createdAt AS LocalDate) AS day, COUNT(DISTINCT h.booking.id) AS total FROM BookingStatusHistory h " +
           "WHERE h.toStatus = com.chickiestudio.booking.entity.BookingStatus.COMPLETED " +
           "AND h.fromStatus <> com.chickiestudio.booking.entity.BookingStatus.COMPLETED " +
           "AND h.booking.status = com.chickiestudio.booking.entity.BookingStatus.COMPLETED " +
           "AND h.createdAt >= :from AND h.createdAt < :to GROUP BY CAST(h.createdAt AS LocalDate)")
    List<DailyCount> countCompletedByDay(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    @Query("SELECT p.booking.id AS bookingId, SUM(p.amount) AS amount FROM Payment p " +
           "WHERE p.booking.id IN :bookingIds AND p.transactionType = com.chickiestudio.payment.entity.TransactionType.RENTAL_FEE " +
           "AND p.status = com.chickiestudio.payment.entity.PaymentStatus.SUCCESS GROUP BY p.booking.id")
    List<BookingPaid> sumRentalPaid(@Param("bookingIds") Collection<Long> bookingIds);

    @Query("SELECT i.variant.product.id AS productId, COUNT(i) AS total FROM ProductItem i " +
           "WHERE i.status <> com.chickiestudio.product.entity.ProductItemStatus.RETIRED GROUP BY i.variant.product.id")
    List<ItemCount> countItemsByProduct();

    @Query("SELECT bi.variant.product.id AS productId, MAX(bi.rentalEndDate) AS lastDate FROM BookingItem bi " +
           "WHERE bi.booking.status IN :statuses GROUP BY bi.variant.product.id")
    List<LastRental> findLastRentals(@Param("statuses") Collection<BookingStatus> statuses);
}
