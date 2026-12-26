-- Migration V18: Khách hàng, danh sách đen và ghi chú nội bộ (CUS-001, CUS-002)
CREATE TABLE `customers` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `full_name` VARCHAR(100) NOT NULL,
    `phone` VARCHAR(20) NOT NULL UNIQUE,
    `email` VARCHAR(255) NULL,
    `address` VARCHAR(255) NULL,
    `note` TEXT NULL,
    `is_blacklisted` BOOLEAN NOT NULL DEFAULT FALSE,
    `blacklist_reason` VARCHAR(500) NULL,
    `blacklisted_at` TIMESTAMP NULL,
    `blacklisted_by` VARCHAR(50) NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_customers_name` (`full_name`),
    INDEX `idx_customers_blacklist` (`is_blacklisted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `customer_notes` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `customer_id` BIGINT NOT NULL,
    `content` TEXT NOT NULL,
    `created_by` VARCHAR(50) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_notes_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
    INDEX `idx_notes_customer` (`customer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `bookings` ADD COLUMN `customer_id` BIGINT NULL AFTER `booking_code`;

-- Tạo hồ sơ khách từ các đơn đã có, chuẩn hóa đầu số +84 về 0
INSERT INTO `customers` (`full_name`, `phone`, `email`, `address`)
SELECT MAX(`customer_name`), t.`normalized_phone`, MAX(`customer_email`), MAX(`delivery_address`)
FROM (
    SELECT `customer_name`, `customer_email`, `delivery_address`,
           CASE WHEN `customer_phone` LIKE '+84%' THEN CONCAT('0', SUBSTRING(`customer_phone`, 4)) ELSE `customer_phone` END AS `normalized_phone`
    FROM `bookings`
) t
GROUP BY t.`normalized_phone`;

UPDATE `bookings` b
JOIN `customers` c ON c.`phone` = CASE WHEN b.`customer_phone` LIKE '+84%' THEN CONCAT('0', SUBSTRING(b.`customer_phone`, 4)) ELSE b.`customer_phone` END
SET b.`customer_id` = c.`id`, b.`updated_at` = b.`updated_at`;

ALTER TABLE `bookings`
    ADD CONSTRAINT `fk_bookings_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL;
