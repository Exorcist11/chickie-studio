package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.DamageStatus;
import com.chickiestudio.payment.entity.DamageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO phản hồi thông tin chi tiết một biên bản phụ phí / hư hại (PAY-003).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DamageResponse {

    private Long id;
    private String damageCode;
    private Long bookingId;
    private String bookingCode;
    private Long bookingItemId;
    private String itemCode;
    private String productName;
    private String variantSize;
    private String variantColor;
    private DamageType damageType;
    private BigDecimal feeAmount;
    private String description;
    private String evidenceImageUrl;
    private DamageStatus status;
    private String voidReason;
    private String voidedBy;
    private LocalDateTime voidedAt;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
