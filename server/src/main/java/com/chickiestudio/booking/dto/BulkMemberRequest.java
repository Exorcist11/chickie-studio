package com.chickiestudio.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record BulkMemberRequest(
        @NotBlank(message = "Tên thành viên không được để trống") @Size(max = 100, message = "Tên thành viên tối đa 100 ký tự") String memberName,
        @Size(max = 20, message = "Số điện thoại thành viên tối đa 20 ký tự") String memberPhone,
        @NotNull(message = "Có thành viên chưa được chọn trang phục") Long variantId
) {
}
