package com.chickiestudio.combo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record ComboRequest(
        @NotBlank(message = "Tên combo không được để trống") @Size(max = 150, message = "Tên combo tối đa 150 ký tự") String name,
        @Size(max = 150, message = "Slug tối đa 150 ký tự") String slug,
        @Size(max = 5000, message = "Mô tả tối đa 5000 ký tự") String description,
        @Size(max = 255) String imageUrl,
        @NotNull(message = "Vui lòng nhập giá thuê combo") @Positive(message = "Giá thuê combo phải lớn hơn 0") BigDecimal rentalPrice,
        @NotNull(message = "Vui lòng nhập tiền cọc combo") @Positive(message = "Tiền cọc combo phải lớn hơn 0") BigDecimal depositPrice,
        @NotEmpty(message = "Combo phải có ít nhất 2 sản phẩm khác nhau") List<@NotNull Long> productIds,
        Boolean isActive
) {
}
