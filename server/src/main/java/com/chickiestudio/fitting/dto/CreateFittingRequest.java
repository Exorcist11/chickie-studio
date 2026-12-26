package com.chickiestudio.fitting.dto;

import com.chickiestudio.common.util.PhoneUtils;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record CreateFittingRequest(
        @NotBlank(message = "Họ và tên không được để trống") @Size(max = 100) String customerName,
        @NotBlank(message = "Số điện thoại không được để trống") @Pattern(regexp = PhoneUtils.PHONE_REGEX, message = PhoneUtils.PHONE_MESSAGE) String customerPhone,
        @Email(message = "Địa chỉ email không đúng định dạng") @Size(max = 255) String customerEmail,
        @NotNull(message = "Vui lòng chọn ngày thử đồ") LocalDate appointmentDate,
        @NotBlank(message = "Vui lòng chọn khung giờ") String timeSlot,
        @Size(max = 5, message = "Chọn tối đa 5 mẫu để thử") List<@NotNull Long> wishlistProductIds,
        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự") String note
) {
}
