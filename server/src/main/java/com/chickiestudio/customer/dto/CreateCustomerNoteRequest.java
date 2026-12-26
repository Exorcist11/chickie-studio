package com.chickiestudio.customer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCustomerNoteRequest(
        @NotBlank(message = "Nội dung ghi chú không được để trống")
        @Size(max = 2000, message = "Ghi chú tối đa 2000 ký tự")
        String content
) {
}
