package com.chickiestudio.customer.dto;

import java.time.LocalDateTime;

public record CustomerNoteResponse(Long id, Long customerId, String content, String createdBy, LocalDateTime createdAt) {
}
