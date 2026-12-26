package com.chickiestudio.customer.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CustomerSummaryResponse(
        Long id,
        String fullName,
        String phone,
        String email,
        long totalOrders,
        BigDecimal totalSpent,
        Boolean isBlacklisted,
        String blacklistReason,
        LocalDateTime createdAt
) {
}
