package com.chickiestudio.laundry.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateTaskRequest(
        @NotNull(message = "Vui lòng nhập chi phí") @PositiveOrZero(message = "Chi phí không được âm") BigDecimal cost,
        @NotNull(message = "Vui lòng chọn ngày dự kiến hoàn thành") LocalDate expectedReadyDate,
        @Size(max = 500) String issueDescription
) {
}
