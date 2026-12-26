package com.chickiestudio.content.service;

import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.util.SlugUtils;

import java.util.function.Predicate;

/** Tạo slug chuẩn SEO và chặn trùng cho bài viết, lookbook. */
final class ContentSlugs {

    private ContentSlugs() {
        // Utility class
    }

    static String resolve(String requestedSlug, String title, Predicate<String> isTaken) {
        String slug = SlugUtils.toSlug(requestedSlug != null && !requestedSlug.isBlank() ? requestedSlug : title);
        if (slug.isEmpty()) {
            throw new BadRequestException("Tiêu đề không tạo được đường dẫn hợp lệ");
        }
        if (isTaken.test(slug)) {
            throw new ConflictException("Đường dẫn đã tồn tại: " + slug);
        }
        return slug;
    }
}
