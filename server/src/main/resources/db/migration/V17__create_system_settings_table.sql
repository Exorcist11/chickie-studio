-- Migration V17: Bảng lưu trữ cấu hình hệ thống động (SET-001)
CREATE TABLE `system_settings` (
    `setting_key` VARCHAR(100) PRIMARY KEY,
    `setting_value` TEXT NOT NULL,
    `data_type` VARCHAR(20) NOT NULL DEFAULT 'STRING',
    `description` VARCHAR(255) NULL,
    `updated_by` VARCHAR(50) NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Không seed dữ liệu: tham số chưa cấu hình tự động dùng giá trị mặc định trong SettingKey (SET-001 BR-04)
