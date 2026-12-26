package com.chickiestudio.upload.service;

import com.chickiestudio.upload.dto.UploadResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface UploadService {
    UploadResponse uploadImage(MultipartFile file);
    List<UploadResponse> uploadImages(List<MultipartFile> files);

    /** Lưu ảnh từ dữ liệu nhị phân, ví dụ chữ ký điện tử (BOK-009). */
    UploadResponse storeImage(byte[] content, String baseName);
}
