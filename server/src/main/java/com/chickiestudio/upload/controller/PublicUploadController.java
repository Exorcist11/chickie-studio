package com.chickiestudio.upload.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.upload.dto.UploadResponse;
import com.chickiestudio.upload.service.UploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Khách tải ảnh thẻ HSSV và ảnh đánh giá (CUS-004, CNT-006). */
@RestController
@RequestMapping("/api/public/uploads")
@RequiredArgsConstructor
public class PublicUploadController {

    private final UploadService uploadService;

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<UploadResponse>> uploadImage(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tải ảnh lên thành công", uploadService.uploadImage(file)));
    }
}
