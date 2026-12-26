package com.chickiestudio.common.config;

import com.chickiestudio.auth.repository.RefreshTokenRepository;
import com.chickiestudio.user.entity.Role;
import com.chickiestudio.user.entity.User;
import com.chickiestudio.user.entity.UserStatus;
import com.chickiestudio.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Migration V1 và V4 tạo sẵn admin, staff với mật khẩu đã công khai trong mã nguồn.
 * Lớp này thay các mật khẩu đó trước khi máy chủ bắt đầu nhận request.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DefaultAccountGuard implements SmartInitializingSingleton {

    private static final List<String> PUBLIC_PASSWORD_HASHES = List.of(
            DataInitializer.DEFAULT_ADMIN_PASSWORD_HASH,
            DataInitializer.DEFAULT_STAFF_PASSWORD_HASH,
            DataInitializer.LEGACY_INVALID_ADMIN_HASH
    );
    private static final Pattern STRONG_PASSWORD = Pattern.compile("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$");

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final TransactionTemplate transactionTemplate;

    @Value("${chickie.security.allow-default-accounts:false}")
    private boolean allowDefaultAccounts;

    @Value("${chickie.security.admin-initial-password:}")
    private String adminInitialPassword;

    @Override
    public void afterSingletonsInstantiated() {
        if (!allowDefaultAccounts) {
            transactionTemplate.executeWithoutResult(status ->
                    userRepository.findByPasswordHashIn(PUBLIC_PASSWORD_HASHES).forEach(this::secure));
        }
    }

    private void secure(User user) {
        if (user.getRole() == Role.ROLE_ADMIN) {
            requireSafeInitialPassword();
            user.setPasswordHash(passwordEncoder.encode(adminInitialPassword));
            user.setFailedAttempts(0);
            user.setLockedUntil(null);
            log.warn("Đã thay mật khẩu mặc định của tài khoản quản trị '{}' bằng ADMIN_INITIAL_PASSWORD", user.getUsername());
        } else {
            user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            user.setStatus(UserStatus.LOCKED);
            log.warn("Đã khóa tài khoản '{}' vì còn dùng mật khẩu mặc định; quản trị viên cần đặt lại mật khẩu rồi mở khóa", user.getUsername());
        }
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUser(user);
    }

    private void requireSafeInitialPassword() {
        boolean isPublic = PUBLIC_PASSWORD_HASHES.stream()
                .anyMatch(hash -> passwordEncoder.matches(adminInitialPassword, hash));
        if (isPublic || !STRONG_PASSWORD.matcher(adminInitialPassword).matches()) {
            throw new IllegalStateException("Tài khoản quản trị còn dùng mật khẩu mặc định. Hãy đặt biến môi trường "
                    + "ADMIN_INITIAL_PASSWORD tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và khác mật khẩu mặc định");
        }
    }
}
