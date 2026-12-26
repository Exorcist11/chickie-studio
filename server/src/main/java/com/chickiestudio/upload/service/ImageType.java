package com.chickiestudio.upload.service;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;

/** Nhận diện định dạng ảnh theo các byte đầu tệp (magic number). */
@Getter
@RequiredArgsConstructor
enum ImageType {
    JPEG(".jpg", "image/jpeg"),
    PNG(".png", "image/png"),
    GIF(".gif", "image/gif"),
    WEBP(".webp", "image/webp");

    private static final byte[] JPEG_HEADER = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG_HEADER = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'};
    private static final byte[] GIF_HEADER = "GIF8".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] RIFF_HEADER = "RIFF".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] WEBP_MARKER = "WEBP".getBytes(StandardCharsets.US_ASCII);
    private static final int WEBP_MARKER_OFFSET = 8;

    private final String extension;
    private final String contentType;

    static Optional<ImageType> detect(byte[] content) {
        if (hasBytesAt(content, 0, JPEG_HEADER)) {
            return Optional.of(JPEG);
        }
        if (hasBytesAt(content, 0, PNG_HEADER)) {
            return Optional.of(PNG);
        }
        if (hasBytesAt(content, 0, GIF_HEADER)) {
            return Optional.of(GIF);
        }
        if (hasBytesAt(content, 0, RIFF_HEADER) && hasBytesAt(content, WEBP_MARKER_OFFSET, WEBP_MARKER)) {
            return Optional.of(WEBP);
        }
        return Optional.empty();
    }

    private static boolean hasBytesAt(byte[] content, int offset, byte[] expected) {
        int end = offset + expected.length;
        return content.length >= end && Arrays.equals(content, offset, end, expected, 0, expected.length);
    }
}
