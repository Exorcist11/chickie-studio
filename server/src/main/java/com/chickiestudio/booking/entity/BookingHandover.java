package com.chickiestudio.booking.entity;

import com.chickiestudio.common.converter.StringListConverter;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/** Biên bản bàn giao hoặc nhận trả đồ kèm ảnh hiện trạng (BOK-009). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "booking_handovers")
public class BookingHandover extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private HandoverType type;

    @Convert(converter = StringListConverter.class)
    @Column(name = "evidence_images", columnDefinition = "TEXT")
    private List<String> evidenceImages;

    @Column(name = "customer_signature_url", length = 255)
    private String customerSignatureUrl;

    @Column(name = "staff_note", length = 255)
    private String staffNote;

    @Column(name = "customer_confirmed_at")
    private LocalDateTime customerConfirmedAt;

    @Column(name = "created_by", nullable = false, length = 50)
    private String createdBy;
}
