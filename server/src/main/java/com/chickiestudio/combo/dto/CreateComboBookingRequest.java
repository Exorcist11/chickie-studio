package com.chickiestudio.combo.dto;

import com.chickiestudio.common.util.PhoneUtils;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Builder;

import java.time.LocalDate;
import java.util.List;

@Builder
public record CreateComboBookingRequest(
        @NotNull(message = "Vui lòng chọn gói combo") Long comboId,
        @NotEmpty(message = "Vui lòng chọn size cho từng sản phẩm trong combo") List<@NotNull Long> variantIds,
        @NotBlank(message = "Họ và tên không được để trống") @Size(max = 100, message = "Họ và tên tối đa 100 ký tự") String customerName,
        @NotBlank(message = "Số điện thoại không được để trống") @Pattern(regexp = PhoneUtils.PHONE_REGEX, message = PhoneUtils.PHONE_MESSAGE) String customerPhone,
        @Email(message = "Địa chỉ email không đúng định dạng") @Size(max = 255) String customerEmail,
        @Pattern(regexp = "^(PICKUP_STORE|SHIP_TO_ADDRESS)?$", message = "Hình thức nhận đồ không hợp lệ") String deliveryMethod,
        @Size(max = 255, message = "Địa chỉ nhận đồ tối đa 255 ký tự") String deliveryAddress,
        @NotNull(message = "Ngày bắt đầu thuê không được để trống") LocalDate rentalStartDate,
        @NotNull(message = "Ngày kết thúc thuê không được để trống") LocalDate rentalEndDate,
        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự") String note
) {
}
