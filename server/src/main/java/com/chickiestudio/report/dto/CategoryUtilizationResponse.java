package com.chickiestudio.report.dto;

public record CategoryUtilizationResponse(
        Long categoryId,
        String categoryName,
        long itemCount,
        long rentedDays,
        long availableDays,
        double utilizationPercent
) {
}
