package com.chickiestudio.laundry.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SendVendorRequest(
        @NotNull(message = "Vui lòng chọn món đồ cần gửi") Long logId,
        @NotBlank(message = "Vui lòng nhập tên đơn vị xử lý") @Size(max = 100) String vendorName,
        LocalDate expectedReadyDate,
        @PositiveOrZero(message = "Chi phí không được âm") BigDecimal cost,
        @Size(max = 500) String issueDescription
) {
}
