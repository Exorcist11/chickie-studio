package com.chickiestudio.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO yêu cầu Admin hủy biên bản hư hại / phụ phí (PAY-003).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoidDamageRequest {

    @NotBlank(message = "Lý do hủy biên bản không được để trống")
    @Size(min = 5, message = "Lý do hủy biên bản phải có tối thiểu 5 ký tự")
    private String reason;
}
