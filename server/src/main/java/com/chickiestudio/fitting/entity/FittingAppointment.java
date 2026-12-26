package com.chickiestudio.fitting.entity;

import com.chickiestudio.common.converter.LongListConverter;
import com.chickiestudio.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

/** Lịch hẹn thử đồ miễn phí tại showroom (BOK-010). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "fitting_appointments",
        uniqueConstraints = @UniqueConstraint(name = "uk_fitting_room", columnNames = {"appointment_date", "time_slot", "room_number"}))
public class FittingAppointment extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "appointment_code", nullable = false, unique = true, length = 50)
    private String appointmentCode;

    @Column(name = "customer_name", nullable = false, length = 100)
    private String customerName;

    @Column(name = "customer_phone", nullable = false, length = 20)
    private String customerPhone;

    @Column(name = "customer_email", length = 255)
    private String customerEmail;

    @Column(name = "appointment_date", nullable = false)
    private LocalDate appointmentDate;

    @Column(name = "time_slot", nullable = false, length = 20)
    private String timeSlot;

    /** Phòng thử 1-4; null khi lịch đã hủy để nhả phòng cho khách khác. */
    @Column(name = "room_number")
    private Integer roomNumber;

    @Convert(converter = LongListConverter.class)
    @Column(name = "wishlist_product_ids", columnDefinition = "TEXT")
    private List<Long> wishlistProductIds;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private FittingStatus status = FittingStatus.CONFIRMED;

    @Column(length = 255)
    private String note;
}
