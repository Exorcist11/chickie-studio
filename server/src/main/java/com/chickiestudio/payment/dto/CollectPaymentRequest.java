package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.TransactionType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * DTO yêu cầu ghi nhận thu tiền (cọc hoặc tiền thuê) trên CRM (PAY-001).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CollectPaymentRequest {

    @NotNull(message = "ID đơn đặt thuê không được để trống")
    private Long bookingId;

    @NotNull(message = "Loại giao dịch không được để trống")
    private TransactionType transactionType;

    @NotNull(message = "Phương thức thanh toán không được để trống")
    private PaymentMethod paymentMethod;

    @NotNull(message = "Số tiền thanh toán không được để trống")
    @Positive(message = "Số tiền thanh toán phải lớn hơn 0")
    private BigDecimal amount;

    @Size(max = 100, message = "Mã tham chiếu ngân hàng không được vượt quá 100 ký tự")
    private String bankTransactionId;

    @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự")
    private String note;
}
