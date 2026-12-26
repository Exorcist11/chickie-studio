package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.TransactionType;
import lombok.Builder;

import java.math.BigDecimal;

@Builder
public record VietQrResponse(
        String bookingCode,
        TransactionType paymentType,
        String bankCode,
        String bankName,
        String bankBin,
        String accountNumber,
        String accountName,
        BigDecimal amount,
        String memo,
        String qrImageUrl,
        String emvcoPayload
) {
}
