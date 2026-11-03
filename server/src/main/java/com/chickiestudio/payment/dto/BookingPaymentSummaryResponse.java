package com.chickiestudio.payment.dto;

import com.chickiestudio.booking.entity.BookingStatus;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO tổng hợp tình hình tài chính và dòng tiền của một đơn đặt thuê (PAY-001).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingPaymentSummaryResponse {

    private Long bookingId;
    private String bookingCode;
    private BookingStatus bookingStatus;

    // Phân hệ Tiền thuê (Doanh thu)
    private BigDecimal totalRentalPrice;
    private BigDecimal paidRentalPrice;
    private BigDecimal remainingRentalPrice;

    @JsonProperty("isRentalPaidInFull")
    private boolean isRentalPaidInFull;

    // Phân hệ Tiền cọc (Ký quỹ tạm giữ)
    private BigDecimal totalDepositPrice;
    private BigDecimal paidDepositPrice;
    private BigDecimal remainingDepositPrice;

    @JsonProperty("isDepositPaidInFull")
    private boolean isDepositPaidInFull;

    // Tổng số tiền thực nhận (cọc + thuê)
    private BigDecimal totalPaidAmount;

    // Danh sách toàn bộ phiếu thu/chi
    private List<PaymentResponse> payments;
}
