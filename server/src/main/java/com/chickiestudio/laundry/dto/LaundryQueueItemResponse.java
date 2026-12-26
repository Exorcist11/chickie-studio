package com.chickiestudio.laundry.dto;

import com.chickiestudio.laundry.entity.LaundryTaskStatus;
import com.chickiestudio.laundry.entity.LaundryTaskType;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDate;

@Builder
public record LaundryQueueItemResponse(
        Long id,
        Long itemId,
        String barcode,
        String productName,
        String variantName,
        LaundryTaskType taskType,
        String vendorName,
        String issueDescription,
        LocalDate sentDate,
        LocalDate expectedReadyDate,
        BigDecimal cost,
        LaundryTaskStatus status,
        NextBookingInfo nextBooking
) {
    /** Đơn thuê kế tiếp của cùng món đồ, dùng để cảnh báo nguy cơ trễ lịch. */
    public record NextBookingInfo(String bookingCode, LocalDate rentalStartDate, long hoursUntilStart, boolean isUrgent) {
    }
}
