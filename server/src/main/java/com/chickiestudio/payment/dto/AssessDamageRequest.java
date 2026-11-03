package com.chickiestudio.payment.dto;

import com.chickiestudio.payment.entity.DamageType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * DTO yêu cầu ghi nhận biên bản hư hại hoặc phụ phí cho đơn hàng (PAY-003).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssessDamageRequest {

    @NotNull(message = "ID đơn hàng không được để trống")
    private Long bookingId;

    private Long bookingItemId;

    @NotNull(message = "Loại phụ phí không được để trống")
    private DamageType damageType;

    @NotNull(message = "Số tiền phụ phí không được để trống")
    @Positive(message = "Số tiền phụ phí phải lớn hơn 0")
    private BigDecimal feeAmount;

    @Size(max = 500, message = "Mô tả không được vượt quá 500 ký tự")
    private String description;

    @Size(max = 255, message = "URL ảnh bằng chứng không được vượt quá 255 ký tự")
    private String evidenceImageUrl;
}
