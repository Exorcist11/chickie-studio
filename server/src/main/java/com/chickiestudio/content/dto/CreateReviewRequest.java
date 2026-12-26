package com.chickiestudio.content.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/** {@code productId} để trống thì lấy sản phẩm đầu tiên trong đơn. */
public record CreateReviewRequest(
        @NotBlank(message = "Vui lòng nhập mã đơn thuê") String bookingCode,
        @NotBlank(message = "Vui lòng nhập số điện thoại đặt đơn") String phone,
        Long productId,
        @NotNull(message = "Vui lòng chọn số sao") @Min(value = 1, message = "Số sao từ 1 đến 5") @Max(value = 5, message = "Số sao từ 1 đến 5") Integer rating,
        @NotBlank(message = "Vui lòng nhập nội dung đánh giá") @Size(min = 10, max = 2000, message = "Nội dung từ 10 đến 2000 ký tự") String comment,
        @Size(max = 5, message = "Tối đa 5 ảnh")
        List<@NotNull @Pattern(regexp = "^/uploads/images/[A-Za-z0-9._-]+$", message = "Ảnh không hợp lệ") String> images
) {
}
