package com.chickiestudio.customer.dto;

import java.time.LocalDateTime;

public record BlacklistResponse(
        Long customerId,
        String phone,
        Boolean isBlacklisted,
        String blacklistReason,
        String blacklistedBy,
        LocalDateTime blacklistedAt
) {
}
