-- Migration V16: Create booking_damages table for surcharge and physical damage assessment (PAY-003)
-- Description: Quản lý biên bản hư hỏng trang phục/thiết bị, ảnh chụp bằng chứng đối chứng và phạt trả trễ hạn

CREATE TABLE `booking_damages` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `damage_code` VARCHAR(50) NOT NULL UNIQUE,
    `booking_id` BIGINT NOT NULL,
    `booking_item_id` BIGINT NULL,
    `damage_type` VARCHAR(50) NOT NULL, -- LATE_RETURN, STAIN_HEAVY, TORN_SEAM, LOST_ACCESSORY, MAJOR_DAMAGE, HARDWARE_DAMAGE
    `fee_amount` DECIMAL(12,2) NOT NULL,
    `description` VARCHAR(500) NULL,
    `evidence_image_url` VARCHAR(255) NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, VOID, DISPUTED
    `void_reason` VARCHAR(255) NULL,
    `voided_by` VARCHAR(50) NULL,
    `voided_at` TIMESTAMP NULL,
    `created_by` VARCHAR(50) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_damages_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_damages_item` FOREIGN KEY (`booking_item_id`) REFERENCES `booking_items` (`id`) ON DELETE SET NULL,
    INDEX `idx_damages_code` (`damage_code`),
    INDEX `idx_damages_booking` (`booking_id`),
    INDEX `idx_damages_booking_status` (`booking_id`, `status`),
    INDEX `idx_damages_item` (`booking_item_id`),
    INDEX `idx_damages_type_status` (`damage_type`, `status`),
    INDEX `idx_damages_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
