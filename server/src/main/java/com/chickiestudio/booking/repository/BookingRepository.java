package com.chickiestudio.booking.repository;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.customer.dto.CustomerSpendingStats;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long>, JpaSpecificationExecutor<Booking> {

    Optional<Booking> findByBookingCode(String bookingCode);

    List<Booking> findByCustomerPhoneOrderByCreatedAtDesc(String customerPhone);

    boolean existsByBookingCode(String bookingCode);

    /** Khóa đơn khi ghi nhận thanh toán tự động để không cộng tiền hai lần (PAY-005). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.bookingCode = :bookingCode")
    Optional<Booking> findByBookingCodeForUpdate(@Param("bookingCode") String bookingCode);

    List<Booking> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    /** Tổng số đơn và tổng chi tiêu chỉ tính đơn COMPLETED (CUS-001 BR-02). */
    @Query("SELECT b.customerId AS customerId, COUNT(b) AS totalOrders, SUM(b.totalRentalPrice) AS totalSpent " +
           "FROM Booking b WHERE b.customerId IN :customerIds " +
           "AND b.status = com.chickiestudio.booking.entity.BookingStatus.COMPLETED GROUP BY b.customerId")
    List<CustomerSpendingStats> sumCompletedByCustomerIds(@Param("customerIds") Collection<Long> customerIds);

    List<Booking> findByStatusInAndRentalStartDateOrderByIdAsc(Collection<BookingStatus> statuses, LocalDate date);

    List<Booking> findByStatusInAndRentalEndDateOrderByIdAsc(Collection<BookingStatus> statuses, LocalDate date);

    List<Booking> findByStatusInAndRentalEndDateBeforeOrderByRentalEndDateAsc(Collection<BookingStatus> statuses, LocalDate date);

    List<Booking> findByStatusAndHoldExpiresAtBetweenOrderByHoldExpiresAtAsc(
            BookingStatus status, LocalDateTime from, LocalDateTime to);

    long countByStatusIn(Collection<BookingStatus> statuses);

    /**
     * Tìm danh sách đơn thuê có trạng thái cụ thể và đã quá hạn ngày trả đồ (BOK-003).
     */
    @Query("SELECT b FROM Booking b WHERE b.status = :status AND b.rentalEndDate < :currentDate")
    List<Booking> findByStatusAndRentalEndDateBefore(
            @Param("status") BookingStatus status,
            @Param("currentDate") LocalDate currentDate
    );

    /**
     * Tìm các đơn hàng có trạng thái cụ thể và đã quá thời hạn giữ chỗ hold_expires_at (BOK-007).
     * Tận dụng composite index (status, hold_expires_at) từ Migration V14.
     */
    @Query("SELECT b FROM Booking b WHERE b.status = :status AND b.holdExpiresAt <= :now")
    List<Booking> findByStatusAndHoldExpiresAtLessThanEqual(
            @Param("status") BookingStatus status,
            @Param("now") LocalDateTime now
    );

    /**
     * Lấy danh sách đơn thuê cho giao diện Calendar trong khoảng ngày [startDate, endDate] (BOK-006).
     */
    @Query("SELECT DISTINCT b FROM Booking b " +
           "LEFT JOIN FETCH b.items bi " +
           "LEFT JOIN FETCH bi.productItem pi " +
           "LEFT JOIN FETCH bi.variant pv " +
           "LEFT JOIN FETCH pv.product p " +
           "WHERE (:status IS NULL OR b.status = :status) " +
           "AND b.status != :excludeStatus " +
           "AND b.rentalStartDate <= :endDate " +
           "AND b.rentalEndDate >= :startDate " +
           "AND (:search IS NULL OR LOWER(b.bookingCode) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "     OR LOWER(b.customerName) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "     OR LOWER(b.customerPhone) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY b.rentalStartDate ASC, b.id ASC")
    List<Booking> findCalendarBookings(
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("status") BookingStatus status,
            @Param("search") String search,
            @Param("excludeStatus") BookingStatus excludeStatus
    );
}
