-- Migration V24: Lịch hẹn thử đồ tại showroom (BOK-010)
CREATE TABLE `fitting_appointments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `appointment_code` VARCHAR(50) NOT NULL UNIQUE,
    `customer_name` VARCHAR(100) NOT NULL,
    `customer_phone` VARCHAR(20) NOT NULL,
    `customer_email` VARCHAR(255) NULL,
    `appointment_date` DATE NOT NULL,
    `time_slot` VARCHAR(20) NOT NULL,
    `room_number` INT NULL, -- 1..4; NULL khi hủy để nhả phòng
    `wishlist_product_ids` TEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'CONFIRMED',
    `note` VARCHAR(255) NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    -- Ràng buộc tối đa 4 khách/khung giờ ngay cả khi nhiều khách đặt cùng lúc (BR-01)
    UNIQUE KEY `uk_fitting_room` (`appointment_date`, `time_slot`, `room_number`),
    INDEX `idx_fitting_phone` (`customer_phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
