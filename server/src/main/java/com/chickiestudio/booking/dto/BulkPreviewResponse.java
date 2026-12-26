package com.chickiestudio.booking.dto;

import lombok.Builder;

import java.math.BigDecimal;
import java.util.List;

/** Bảng xem trước đơn nhóm: từng thành viên, tình trạng kho và tổng tiền sau chiết khấu. */
@Builder
public record BulkPreviewResponse(
        List<BulkPreviewRow> rows,
        int totalMembers,
        int availableMembers,
        int discountPercent,
        BigDecimal grossRental,
        BigDecimal discountAmount,
        BigDecimal totalRental,
        BigDecimal totalDeposit,
        boolean canCreate
) {
    @Builder
    public record BulkPreviewRow(
            int rowNumber,
            String memberName,
            String memberPhone,
            Long productId,
            String productName,
            Long variantId,
            String size,
            String color,
            boolean available,
            String error,
            List<VariantOption> options
    ) {
    }

    /** Các size khác của cùng sản phẩm để nhân viên đổi nhanh. */
    public record VariantOption(Long variantId, String size, String color, int remaining) {
    }
}
