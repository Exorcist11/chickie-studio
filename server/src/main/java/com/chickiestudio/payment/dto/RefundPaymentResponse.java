package com.chickiestudio.payment.dto;

import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.PaymentStatus;
import com.chickiestudio.payment.entity.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO phản hồi kết quả hoàn trả tiền cọc cho khách hàng (PAY-002).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundPaymentResponse {

    private Long paymentId;
    private String paymentCode;
    private Long bookingId;
    private String bookingCode;
    private TransactionType transactionType;
    private PaymentMethod paymentMethod;
    private BigDecimal amount;
    private PaymentStatus status;
    private BookingStatus bookingStatus;
    private LocalDateTime refundedAt;
}
