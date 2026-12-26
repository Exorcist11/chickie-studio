package com.chickiestudio.setting.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Builder;

/** Toàn bộ tham số cấu hình; dùng cho cả đọc và cập nhật trên CRM (SET-001). */
@Builder(toBuilder = true)
public record SystemSettingsDto(
        @NotBlank(message = "Tên cửa hàng không được để trống") @Size(max = 150) String shopName,
        @NotBlank(message = "Hotline không được để trống") @Size(max = 20) String hotline,
        @Size(max = 20) String complaintHotline,
        @Size(max = 20) String zaloPhone,
        @Pattern(regexp = "^(https?://.*)?$", message = "Link Facebook phải bắt đầu bằng http:// hoặc https://") @Size(max = 255) String facebookUrl,
        @NotBlank(message = "Địa chỉ không được để trống") @Size(max = 255) String address,
        @NotBlank(message = "Giờ mở cửa không được để trống") @Size(max = 100) String openHours,

        @NotNull @Min(value = 0, message = "Ngày đệm không được âm") @Max(value = 7, message = "Ngày đệm tối đa 7 ngày") Integer clothingBufferDays,
        @NotNull @Min(value = 0, message = "Ngày đệm không được âm") @Max(value = 7, message = "Ngày đệm tối đa 7 ngày") Integer cameraBufferDays,
        @NotNull @Min(value = 1, message = "Số ngày thuê tối đa phải từ 1 ngày") @Max(value = 60, message = "Số ngày thuê tối đa không quá 60 ngày") Integer maxRentalDays,

        @NotNull
        @Min(value = 10, message = "Tỷ lệ tiền cọc phải nằm trong khoảng từ 10% đến 100%")
        @Max(value = 100, message = "Tỷ lệ tiền cọc phải nằm trong khoảng từ 10% đến 100%")
        Integer defaultDepositRatePercent,
        @NotNull @Min(value = 10, message = "Thời gian giữ chỗ tối thiểu 10 phút") @Max(value = 2880, message = "Thời gian giữ chỗ tối đa 48 giờ") Integer holdDurationMinutes,

        @Pattern(regexp = "^([0-9]{6})?$", message = "Mã BIN ngân hàng gồm 6 chữ số") String bankBin,
        @Size(max = 20) String bankCode,
        @Size(max = 100) String bankName,
        @Pattern(regexp = "^([0-9A-Za-z]{4,19})?$", message = "Số tài khoản ngân hàng không hợp lệ") String bankAccountNumber,
        @Size(max = 100) String bankAccountName,

        @Size(max = 100) String mailSenderName,
        @Email(message = "Email người gửi không đúng định dạng") @Size(max = 255) String mailSenderEmail,

        @Size(max = 255) String announcementText,
        @Pattern(regexp = "^(/.*|https?://.*)?$", message = "Link thông báo phải là đường dẫn nội bộ hoặc http(s)") @Size(max = 255) String announcementLink
) {
}
