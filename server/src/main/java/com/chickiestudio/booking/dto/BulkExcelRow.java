package com.chickiestudio.booking.dto;

/** Một dòng đọc từ file Excel danh sách lớp. */
public record BulkExcelRow(
        int rowNumber,
        String memberName,
        String memberPhone,
        String productCode,
        String color,
        String size,
        Double heightCm,
        Double weightKg
) {
}
