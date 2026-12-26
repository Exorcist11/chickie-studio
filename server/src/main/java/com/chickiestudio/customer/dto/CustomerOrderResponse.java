package com.chickiestudio.customer.dto;

import com.chickiestudio.booking.entity.BookingStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Một dòng trong lịch sử thuê đồ của khách. */
public record CustomerOrderResponse(
        Long bookingId,
        String bookingCode,
        LocalDate rentalStartDate,
        LocalDate rentalEndDate,
        List<String> productNames,
        BookingStatus status,
        BigDecimal totalRentalPrice
) {
}
