package com.chickiestudio.common.config;

import com.chickiestudio.auth.repository.RefreshTokenRepository;
import com.chickiestudio.support.IntegrationTest;
import com.chickiestudio.user.entity.Role;
import com.chickiestudio.user.entity.User;
import com.chickiestudio.user.entity.UserStatus;
import com.chickiestudio.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Transactional
class DefaultAccountGuardTest extends IntegrationTest {

    private static final String NEW_PASSWORD = "ChiDungChoTest1";

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private RefreshTokenRepository refreshTokenRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private PlatformTransactionManager transactionManager;

    private DefaultAccountGuard guard;

    @BeforeEach
    void setUp() {
        guard = new DefaultAccountGuard(userRepository, refreshTokenRepository, passwordEncoder,
                new TransactionTemplate(transactionManager));
        ReflectionTestUtils.setField(guard, "adminInitialPassword", NEW_PASSWORD);
        save("admin", Role.ROLE_ADMIN, DataInitializer.DEFAULT_ADMIN_PASSWORD_HASH);
        save("staff", Role.ROLE_STAFF, DataInitializer.DEFAULT_STAFF_PASSWORD_HASH);
    }

    @Test
    @DisplayName("Thay mật khẩu mặc định của admin và khóa staff")
    void replacesPublicPasswords() {
        guard.afterSingletonsInstantiated();

        User admin = find("admin");
        assertThat(passwordEncoder.matches(NEW_PASSWORD, admin.getPasswordHash())).isTrue();
        assertThat(admin.getStatus()).isEqualTo(UserStatus.ACTIVE);
        User staff = find("staff");
        assertThat(staff.getStatus()).isEqualTo(UserStatus.LOCKED);
        assertThat(staff.getPasswordHash()).isNotEqualTo(DataInitializer.DEFAULT_STAFF_PASSWORD_HASH);
    }

    @Test
    @DisplayName("Không động tới tài khoản đã đổi mật khẩu, kể cả khi thiếu ADMIN_INITIAL_PASSWORD")
    void keepsCustomPasswords() {
        String customHash = passwordEncoder.encode("MatKhauRieng9");
        save("admin", Role.ROLE_ADMIN, customHash);
        save("staff", Role.ROLE_STAFF, customHash);
        ReflectionTestUtils.setField(guard, "adminInitialPassword", "");

        guard.afterSingletonsInstantiated();

        assertThat(find("admin").getPasswordHash()).isEqualTo(customHash);
        assertThat(find("staff").getPasswordHash()).isEqualTo(customHash);
        assertThat(find("staff").getStatus()).isEqualTo(UserStatus.ACTIVE);
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "yeu", "Admin@123456"})
    @DisplayName("Dừng khởi động khi mật khẩu ban đầu trống, yếu hoặc là mật khẩu công khai")
    void rejectsUnsafeInitialPassword(String password) {
        ReflectionTestUtils.setField(guard, "adminInitialPassword", password);

        assertThatThrownBy(guard::afterSingletonsInstantiated)
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_INITIAL_PASSWORD");
    }

    @Test
    @DisplayName("Giữ tài khoản mặc định khi chạy ở môi trường phát triển")
    void keepsDefaultsWhenAllowed() {
        ReflectionTestUtils.setField(guard, "allowDefaultAccounts", true);

        guard.afterSingletonsInstantiated();

        assertThat(find("admin").getPasswordHash()).isEqualTo(DataInitializer.DEFAULT_ADMIN_PASSWORD_HASH);
    }

    private User find(String username) {
        return userRepository.findByUsername(username).orElseThrow();
    }

    private void save(String username, Role role, String hash) {
        User user = userRepository.findByUsername(username).orElseGet(() -> User.builder()
                .username(username).email(username + "@chickiestudio.vn").fullName(username).build());
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        user.setPasswordHash(hash);
        userRepository.saveAndFlush(user);
    }
}
