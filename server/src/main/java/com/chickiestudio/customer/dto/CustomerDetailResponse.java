package com.chickiestudio.customer.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record CustomerDetailResponse(
        Long id,
        String fullName,
        String phone,
        String email,
        String address,
        String note,
        long totalOrders,
        BigDecimal totalSpent,
        Boolean isBlacklisted,
        String blacklistReason,
        LocalDateTime blacklistedAt,
        String blacklistedBy,
        LocalDateTime createdAt,
        List<CustomerOrderResponse> orders
) {
}
