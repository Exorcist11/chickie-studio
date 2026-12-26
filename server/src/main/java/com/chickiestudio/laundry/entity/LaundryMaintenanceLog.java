package com.chickiestudio.laundry.entity;

import com.chickiestudio.common.entity.BaseEntity;
import com.chickiestudio.product.entity.ProductItem;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Một lượt giặt ủi hoặc sửa chữa của món đồ vật lý (CAT-008). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "laundry_maintenance_logs")
public class LaundryMaintenanceLog extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_item_id", nullable = false)
    private ProductItem productItem;

    @Enumerated(EnumType.STRING)
    @Column(name = "task_type", nullable = false, length = 30)
    private LaundryTaskType taskType;

    @Column(name = "vendor_name", length = 100)
    private String vendorName;

    @Column(name = "issue_description", length = 500)
    private String issueDescription;

    @Column(name = "sent_date", nullable = false)
    private LocalDate sentDate;

    @Column(name = "expected_ready_date", nullable = false)
    private LocalDate expectedReadyDate;

    @Column(name = "actual_ready_date")
    private LocalDateTime actualReadyDate;

    @Column(nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal cost = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private LaundryTaskStatus status = LaundryTaskStatus.IN_PROGRESS;

    @Column(name = "inspected_by", length = 50)
    private String inspectedBy;

    @Column(name = "quality_note", length = 255)
    private String qualityNote;

    @Column(name = "created_by", nullable = false, length = 50)
    private String createdBy;
}
