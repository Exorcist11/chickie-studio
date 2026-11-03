package com.chickiestudio.payment.dto;

import com.chickiestudio.booking.entity.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * DTO phản hồi số dư tiền cọc khả dụng để hoàn trả cho khách hàng (PAY-002).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DepositBalanceResponse {

    private Long bookingId;
    private String bookingCode;
    private BookingStatus bookingStatus;

    // Phân hệ Tiền cọc
    private BigDecimal totalDepositCollected;
    private BigDecimal totalPreviousRefunded;
    private BigDecimal netAvailableRefund;

    // Phân hệ Phụ phí & Khấu trừ (PAY-003)
    @Builder.Default
    private BigDecimal totalDamages = BigDecimal.ZERO;

    @Builder.Default
    private BigDecimal suggestedRefundAmount = BigDecimal.ZERO;

    // Thông tin khách hàng nhận cọc
    private String customerName;
    private String customerPhone;
    private String customerEmail;
}
