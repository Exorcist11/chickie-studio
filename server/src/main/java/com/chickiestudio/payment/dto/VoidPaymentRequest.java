package com.chickiestudio.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO yêu cầu Admin hủy phiếu thu nhập sai số tiền (PAY-001).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VoidPaymentRequest {

    @NotBlank(message = "Lý do hủy phiếu thu không được để trống")
    @Size(min = 5, max = 255, message = "Lý do hủy phiếu thu phải từ 5 đến 255 ký tự")
    private String reason;
}
