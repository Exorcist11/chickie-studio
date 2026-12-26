package com.chickiestudio.laundry.repository;

import com.chickiestudio.laundry.entity.LaundryMaintenanceLog;
import com.chickiestudio.laundry.entity.LaundryTaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface LaundryMaintenanceLogRepository extends JpaRepository<LaundryMaintenanceLog, Long> {

    @Query("SELECT l FROM LaundryMaintenanceLog l " +
           "JOIN FETCH l.productItem i JOIN FETCH i.variant v JOIN FETCH v.product " +
           "WHERE l.status = :status ORDER BY l.expectedReadyDate ASC, l.id ASC")
    List<LaundryMaintenanceLog> findQueue(@Param("status") LaundryTaskStatus status);

    Optional<LaundryMaintenanceLog> findFirstByProductItemIdAndStatusOrderByIdDesc(Long productItemId, LaundryTaskStatus status);

    boolean existsByProductItemIdAndStatus(Long productItemId, LaundryTaskStatus status);

    long countByStatusAndActualReadyDateGreaterThanEqual(LaundryTaskStatus status, LocalDateTime from);
}
