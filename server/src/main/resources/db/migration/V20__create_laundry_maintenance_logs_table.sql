-- Migration V20: Hàng đợi giặt ủi và sửa chữa trang phục (CAT-008)
CREATE TABLE `laundry_maintenance_logs` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `product_item_id` BIGINT NOT NULL,
    `task_type` VARCHAR(30) NOT NULL,
    `vendor_name` VARCHAR(100) NULL,
    `issue_description` VARCHAR(500) NULL,
    `sent_date` DATE NOT NULL,
    `expected_ready_date` DATE NOT NULL,
    `actual_ready_date` TIMESTAMP NULL,
    `cost` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    `status` VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS',
    `inspected_by` VARCHAR(50) NULL,
    `quality_note` VARCHAR(255) NULL,
    `created_by` VARCHAR(50) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_laundry_item` FOREIGN KEY (`product_item_id`) REFERENCES `product_items` (`id`) ON DELETE CASCADE,
    INDEX `idx_laundry_item` (`product_item_id`),
    INDEX `idx_laundry_status_dates` (`status`, `expected_ready_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Đưa các món đang giặt / đang sửa sẵn có vào hàng đợi để không bị bỏ sót
INSERT INTO `laundry_maintenance_logs` (`product_item_id`, `task_type`, `sent_date`, `expected_ready_date`, `created_by`)
SELECT `id`, CASE WHEN `status` = 'LAUNDRY' THEN 'LAUNDRY_IN_HOUSE' ELSE 'REPAIR_IN_HOUSE' END,
       CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 DAY), 'SYSTEM'
FROM `product_items` WHERE `status` IN ('LAUNDRY', 'MAINTENANCE');
