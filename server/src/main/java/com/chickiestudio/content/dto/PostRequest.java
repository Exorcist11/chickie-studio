package com.chickiestudio.content.dto;

import com.chickiestudio.content.entity.PostStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PostRequest(
        @NotBlank(message = "Tiêu đề không được để trống") @Size(max = 255) String title,
        @Size(max = 255) String slug,
        @NotBlank(message = "Vui lòng chọn ảnh đại diện") @Size(max = 255) String thumbnailUrl,
        @NotBlank(message = "Tóm tắt không được để trống") @Size(max = 500, message = "Tóm tắt tối đa 500 ký tự") String summary,
        @NotBlank(message = "Nội dung không được để trống") @Size(max = 100_000, message = "Nội dung quá dài") String content,
        @NotNull(message = "Vui lòng chọn trạng thái bài viết") PostStatus status,
        @Size(max = 6, message = "Chỉ được gắn tối đa 6 sản phẩm") List<@NotNull Long> productIds
) {
}
