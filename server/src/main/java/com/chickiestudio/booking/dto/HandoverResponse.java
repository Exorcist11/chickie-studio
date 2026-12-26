package com.chickiestudio.booking.dto;

import com.chickiestudio.booking.entity.HandoverType;
import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.List;

public record HandoverResponse(
        Long id,
        HandoverType type,
        List<String> evidenceImages,
        String customerSignatureUrl,
        String staffNote,
        LocalDateTime customerConfirmedAt,
        @JsonInclude(JsonInclude.Include.NON_NULL) String createdBy,
        LocalDateTime createdAt
) {
}
