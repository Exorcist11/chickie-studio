-- Migration V23: Biên bản bàn giao kèm ảnh và chữ ký (BOK-009)
CREATE TABLE `booking_handovers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `booking_id` BIGINT NOT NULL,
    `type` VARCHAR(20) NOT NULL,
    `evidence_images` TEXT NULL,
    `customer_signature_url` VARCHAR(255) NULL,
    `staff_note` VARCHAR(255) NULL,
    `customer_confirmed_at` TIMESTAMP NULL,
    `created_by` VARCHAR(50) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_handover_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
    INDEX `idx_handover_booking` (`booking_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
