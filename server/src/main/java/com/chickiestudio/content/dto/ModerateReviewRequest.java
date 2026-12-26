package com.chickiestudio.content.dto;

import com.chickiestudio.content.entity.ReviewStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ModerateReviewRequest(
        @NotNull(message = "Vui lòng chọn trạng thái") ReviewStatus status,
        @Size(max = 255) String rejectReason,
        @Size(max = 1000, message = "Phản hồi tối đa 1000 ký tự") String adminReply,
        Boolean isPinned
) {
}
