package com.chickiestudio.booking.dto;

import com.chickiestudio.common.util.PhoneUtils;
import jakarta.validation.Valid;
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
public record BulkCreateRequest(
        @NotBlank(message = "Tên lớp / nhóm không được để trống") @Size(max = 100, message = "Tên nhóm tối đa 100 ký tự") String groupName,
        @NotBlank(message = "Tên người đại diện không được để trống") @Size(max = 100) String customerName,
        @NotBlank(message = "Số điện thoại không được để trống") @Pattern(regexp = PhoneUtils.PHONE_REGEX, message = PhoneUtils.PHONE_MESSAGE) String customerPhone,
        @Email(message = "Địa chỉ email không đúng định dạng") @Size(max = 255) String customerEmail,
        @Pattern(regexp = "^(PICKUP_STORE|SHIP_TO_ADDRESS)?$", message = "Hình thức nhận đồ không hợp lệ") String deliveryMethod,
        @Size(max = 255) String deliveryAddress,
        @NotNull(message = "Ngày bắt đầu thuê không được để trống") LocalDate rentalStartDate,
        @NotNull(message = "Ngày kết thúc thuê không được để trống") LocalDate rentalEndDate,
        @Size(max = 500) String note,
        @NotEmpty(message = "Danh sách thành viên không được để trống") @Size(max = 200, message = "Đơn nhóm tối đa 200 thành viên") List<@Valid BulkMemberRequest> members
) {
}
