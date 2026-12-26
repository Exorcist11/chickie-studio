package com.chickiestudio.report.dto;

import java.time.LocalDate;

public record DashboardSummaryResponse(
        LocalDate todayDate,
        long todayDeliverCount,
        long todayReturnCount,
        long overdueCount,
        long expiringHoldCount,
        long totalActiveRentals
) {
}
