package com.chickiestudio.product.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateAccessoriesRequest(
        @NotNull(message = "Danh sách phụ kiện không được để trống")
        @Size(max = 10, message = "Chỉ được liên kết tối đa 10 phụ kiện")
        List<@NotNull Long> accessoryIds
) {
}
