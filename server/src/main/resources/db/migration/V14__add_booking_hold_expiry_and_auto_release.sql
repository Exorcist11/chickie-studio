-- Migration V14: Thêm trường quản lý thời hạn giữ chỗ và gia hạn cọc (BOK-007)
-- Description: Hỗ trợ cơ chế giữ chỗ tạm thời và Background Scheduler quét giải phóng kho tự động

ALTER TABLE `bookings`
    ADD COLUMN `hold_expires_at` DATETIME NULL AFTER `rental_end_date`,
    ADD COLUMN `extension_count` INT NOT NULL DEFAULT 0 AFTER `hold_expires_at`;

-- Composite index tối ưu cho Background Scheduler quét các đơn quá hạn
CREATE INDEX `idx_bookings_hold_cleanup` 
    ON `bookings` (`status`, `hold_expires_at`);

-- Cập nhật thời hạn giữ chỗ mặc định 120 phút cho các đơn PENDING hiện hữu (nếu có)
UPDATE `bookings`
SET `hold_expires_at` = DATE_ADD(`created_at`, INTERVAL 120 MINUTE)
WHERE `status` = 'PENDING' AND `hold_expires_at` IS NULL;
