package com.chickiestudio.booking.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Kiểm tra lại tồn kho sau khi nhân viên sửa size trên bảng xem trước. */
public record BulkCheckRequest(
        @NotNull(message = "Ngày bắt đầu thuê không được để trống") LocalDate rentalStartDate,
        @NotNull(message = "Ngày kết thúc thuê không được để trống") LocalDate rentalEndDate,
        @NotEmpty(message = "Danh sách thành viên không được để trống") @Size(max = 200, message = "Đơn nhóm tối đa 200 thành viên") List<@Valid BulkMemberRequest> members
) {
}
