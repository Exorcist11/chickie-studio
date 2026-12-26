package com.chickiestudio.fitting.dto;

import com.chickiestudio.fitting.entity.FittingStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateFittingStatusRequest(@NotNull(message = "Vui lòng chọn trạng thái") FittingStatus status) {
}
