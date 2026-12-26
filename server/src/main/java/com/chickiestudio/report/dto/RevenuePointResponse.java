package com.chickiestudio.report.dto;

import java.math.BigDecimal;

/** Số liệu một ngày (yyyy-MM-dd) hoặc một tháng (yyyy-MM). */
public record RevenuePointResponse(
        String label,
        BigDecimal rentalIncome,
        BigDecimal surchargeIncome,
        BigDecimal depositCollected,
        BigDecimal depositRefunded,
        long completedOrders
) {
}
