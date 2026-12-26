package com.chickiestudio.content.dto;

import java.time.LocalDateTime;
import java.util.List;

/** Đánh giá công khai: không có số điện thoại hay mã đơn. */
public record ReviewResponse(
        Long id,
        String customerName,
        Integer rating,
        String comment,
        List<String> images,
        String adminReply,
        Boolean isPinned,
        LocalDateTime createdAt
) {
}
