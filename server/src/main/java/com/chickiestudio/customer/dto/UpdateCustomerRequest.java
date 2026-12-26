package com.chickiestudio.customer.dto;

import com.chickiestudio.common.util.PhoneUtils;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateCustomerRequest(
        @NotBlank(message = "Họ và tên không được để trống") @Size(max = 100, message = "Họ và tên tối đa 100 ký tự") String fullName,
        @NotBlank(message = "Số điện thoại không được để trống") @Pattern(regexp = PhoneUtils.PHONE_REGEX, message = PhoneUtils.PHONE_MESSAGE) String phone,
        @Email(message = "Địa chỉ email không đúng định dạng") @Size(max = 255) String email,
        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự") String address,
        @Size(max = 2000, message = "Ghi chú tối đa 2000 ký tự") String note
) {
}
