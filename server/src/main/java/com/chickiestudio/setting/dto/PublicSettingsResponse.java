package com.chickiestudio.setting.dto;

import lombok.Builder;

/** Thông tin công khai cho website khách; không chứa thiết lập nội bộ (SET-001 BR-03). */
@Builder
public record PublicSettingsResponse(
        String shopName,
        String hotline,
        String complaintHotline,
        String zaloPhone,
        String facebookUrl,
        String address,
        String openHours,
        int maxRentalDays,
        int defaultDepositRatePercent,
        int holdDurationMinutes,
        String announcementText,
        String announcementLink,
        boolean bankTransferEnabled,
        boolean vnpayEnabled
) {
}
