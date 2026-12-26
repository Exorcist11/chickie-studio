package com.chickiestudio.fitting.dto;

import com.chickiestudio.fitting.entity.FittingStatus;

import java.time.LocalDate;
import java.util.List;

public record FittingResponse(
        Long id,
        String appointmentCode,
        String customerName,
        String customerPhone,
        String customerEmail,
        LocalDate appointmentDate,
        String timeSlot,
        Integer roomNumber,
        FittingStatus status,
        String note,
        List<WishlistProduct> wishlist
) {
    public record WishlistProduct(Long id, String name) {
    }
}
