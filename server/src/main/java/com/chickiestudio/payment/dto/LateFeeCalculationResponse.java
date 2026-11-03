package com.chickiestudio.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * DTO phản hồi tính toán phí phạt trả trễ hạn đề xuất (PAY-003).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LateFeeCalculationResponse {

    private Long bookingId;
    private String bookingCode;
    private LocalDate rentalStartDate;
    private LocalDate rentalEndDate;
    private LocalDateTime actualReturnTime;
    private long daysLate;
    private BigDecimal dailyRentalRate;
    private BigDecimal suggestedLateFee;
    private boolean eligibleForGracePeriod;
    private String explanation;
}
