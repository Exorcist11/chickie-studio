package com.chickiestudio.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

/** {@code signatureDataUrl} là ảnh PNG dạng data URL từ khung ký tên. */
public record HandoverRequest(
        @NotEmpty(message = "Vui lòng chụp ít nhất 1 ảnh hiện trạng") @Size(max = 10, message = "Tối đa 10 ảnh hiện trạng") List<@NotBlank @Size(max = 255) String> evidenceImages,
        @Size(max = 700_000, message = "Ảnh chữ ký quá lớn") String signatureDataUrl,
        @Size(max = 255, message = "Ghi chú tối đa 255 ký tự") String staffNote
) {
}
