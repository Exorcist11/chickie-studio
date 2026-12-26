package com.chickiestudio.common.util;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    public static final String SYSTEM_ACTOR = "SYSTEM";
    private static final String ROLE_ADMIN = "ROLE_ADMIN";

    private SecurityUtils() {
        // Utility class
    }

    /** Tên đăng nhập của người đang thao tác; trả về SYSTEM khi chạy ngoài phiên đăng nhập. */
    public static String currentUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getName() != null ? authentication.getName() : SYSTEM_ACTOR;
    }

    public static boolean isAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(authority -> ROLE_ADMIN.equals(authority.getAuthority()));
    }
}
