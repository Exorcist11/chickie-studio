package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * DTO yêu cầu hoàn trả tiền cọc cho khách hàng (PAY-002).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundPaymentRequest {

    @NotNull(message = "Mã đơn hàng không được để trống")
    private Long bookingId;

    @NotNull(message = "Số tiền hoàn không được để trống")
    @DecimalMin(value = "1.0", message = "Số tiền hoàn phải lớn hơn 0")
    private BigDecimal refundAmount;

    @DecimalMin(value = "0.0", message = "Số tiền khấu trừ không được âm")
    private BigDecimal deductionAmount;

    private String deductionReason;

    @NotNull(message = "Phương thức hoàn tiền không được để trống")
    private PaymentMethod paymentMethod;

    private String bankName;
    private String bankAccountNumber;
    private String bankAccountHolder;
    private String bankTransactionId;
    private String note;
}
