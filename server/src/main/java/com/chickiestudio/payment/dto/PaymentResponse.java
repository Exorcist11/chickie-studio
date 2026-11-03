package com.chickiestudio.payment.dto;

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
 * DTO phản hồi thông tin chi tiết một phiếu thu/chi thanh toán (PAY-001).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponse {

    private Long id;
    private String paymentCode;
    private Long bookingId;
    private String bookingCode;
    private TransactionType transactionType;
    private PaymentMethod paymentMethod;
    private BigDecimal amount;
    private PaymentStatus status;
    private String bankTransactionId;
    private String note;
    private String createdBy;
    private String voidedBy;
    private String voidReason;
    private LocalDateTime voidedAt;
    private LocalDateTime createdAt;
}
