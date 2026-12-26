package com.chickiestudio.laundry.dto;

import com.chickiestudio.product.entity.ProductItemStatus;

import java.time.LocalDateTime;

public record LaundryActionResponse(Long itemId, String barcode, ProductItemStatus itemStatus, LocalDateTime completedAt) {
}
