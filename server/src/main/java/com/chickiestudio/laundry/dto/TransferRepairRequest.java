package com.chickiestudio.laundry.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Lý do bắt buộc khi chuyển sửa chữa hoặc thanh lý món đồ. */
public record TransferRepairRequest(
        @NotBlank(message = "Vui lòng mô tả tình trạng hư hỏng") @Size(max = 500) String issueDescription
) {
}
