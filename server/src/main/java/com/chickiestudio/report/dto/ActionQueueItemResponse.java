package com.chickiestudio.report.dto;

import com.chickiestudio.booking.entity.BookingStatus;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Builder
public record ActionQueueItemResponse(
        Long bookingId,
        String bookingCode,
        String customerName,
        String customerPhone,
        BookingStatus status,
        String deliveryMethod,
        LocalDate rentalStartDate,
        LocalDate rentalEndDate,
        LocalDateTime holdExpiresAt,
        List<QueueItem> items,
        BigDecimal totalRentalPrice,
        BigDecimal totalDepositPrice,
        boolean isRentalPaid
) {
    public record QueueItem(Long bookingItemId, String productName, String variantName, String barcode) {
    }
}
