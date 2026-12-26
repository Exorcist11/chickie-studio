package com.chickiestudio.fitting.dto;

import jakarta.validation.constraints.NotBlank;

public record CancelFittingRequest(
        @NotBlank(message = "Vui lòng nhập mã lịch hẹn") String appointmentCode,
        @NotBlank(message = "Vui lòng nhập số điện thoại") String phone
) {
}
