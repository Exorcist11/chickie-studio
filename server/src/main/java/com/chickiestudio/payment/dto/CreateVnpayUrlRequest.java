package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CreateVnpayUrlRequest(
        @NotBlank(message = "Mã đơn đặt thuê không được để trống") String bookingCode,
        TransactionType paymentType,
        @Pattern(regexp = "^[A-Za-z0-9]{0,20}$", message = "Mã ngân hàng không hợp lệ") String bankCode
) {
}
