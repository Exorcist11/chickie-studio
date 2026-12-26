package com.chickiestudio.laundry.dto;

import jakarta.validation.constraints.Size;

public record CompleteTaskRequest(@Size(max = 255, message = "Ghi chú tối đa 255 ký tự") String qualityNote) {
}
