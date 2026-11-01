package com.chickiestudio.booking.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExtendHoldRequest {

    @NotNull(message = "Thời gian gia hạn không được để trống")
    @Min(value = 1, message = "Thời gian gia hạn tối thiểu là 1 phút")
    @Max(value = 120, message = "Thời gian gia hạn tối đa mỗi lần là 120 phút")
    private Integer additionalMinutes;

    @NotBlank(message = "Lý do gia hạn không được để trống")
    @Size(max = 255, message = "Lý do gia hạn không được vượt quá 255 ký tự")
    private String reason;
}
