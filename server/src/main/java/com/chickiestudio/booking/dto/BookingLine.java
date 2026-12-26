package com.chickiestudio.booking.dto;

import com.chickiestudio.product.entity.ProductItem;
import lombok.Builder;

import java.math.BigDecimal;

/** Một món đồ đã được phân bổ kèm giá, chuẩn bị ghi vào đơn. */
@Builder
public record BookingLine(
        ProductItem item,
        BigDecimal rentalPrice,
        BigDecimal depositPrice,
        String memberName,
        String memberPhone
) {
}
