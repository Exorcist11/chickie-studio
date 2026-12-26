package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.TransactionType;

import java.math.BigDecimal;

/** Khoản khách cần trả tiếp theo của một đơn thuê. */
public record PayableAmount(TransactionType type, BigDecimal amount) {
}
