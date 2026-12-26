package com.chickiestudio.report.dto;

import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Các tổng theo phương thức là số thực thu sau khi trừ tiền cọc đã hoàn bằng cùng phương thức. */
@Builder
public record RevenueSummaryResponse(
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal totalNetRevenue,
        BigDecimal totalRentalIncome,
        BigDecimal totalSurchargeIncome,
        BigDecimal totalDepositCollected,
        BigDecimal totalDepositRefunded,
        BigDecimal holdingDepositBalance,
        BigDecimal grossCashIn,
        BigDecimal cashTotal,
        BigDecimal bankTransferTotal,
        BigDecimal onlineTotal,
        long totalOrdersCompleted
) {
}
