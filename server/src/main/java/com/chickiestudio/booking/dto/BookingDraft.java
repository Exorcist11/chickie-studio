package com.chickiestudio.booking.dto;

import com.chickiestudio.booking.entity.BookingStatus;
import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Dữ liệu đã kiểm tra và tính giá, dùng chung cho đơn lẻ, combo và đơn nhóm. */
@Builder
public record BookingDraft(
        String customerName,
        String customerPhone,
        String customerEmail,
        String deliveryMethod,
        String deliveryAddress,
        LocalDate rentalStartDate,
        LocalDate rentalEndDate,
        String note,
        List<BookingLine> lines,
        BigDecimal discountAmount,
        String couponCode,
        boolean studentDiscount,
        String studentCardImageUrl,
        String comboName,
        String groupName,
        BookingStatus initialStatus,
        String createdBy,
        String historyNote
) {
    public boolean isGroupOrder() {
        return groupName != null;
    }
}
