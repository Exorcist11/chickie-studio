-- Migration V29: Đánh giá của khách đã thuê (CNT-006)
CREATE TABLE `reviews` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `product_id` BIGINT NOT NULL,
    `booking_id` BIGINT NOT NULL UNIQUE, -- Mỗi đơn chỉ đánh giá 1 lần (BR-01)
    `customer_name` VARCHAR(100) NOT NULL,
    `customer_phone` VARCHAR(20) NOT NULL,
    `rating` INT NOT NULL,
    `comment` TEXT NOT NULL,
    `images` TEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING_APPROVAL',
    `admin_reply` TEXT NULL,
    `reject_reason` VARCHAR(255) NULL,
    `is_pinned` BOOLEAN NOT NULL DEFAULT FALSE,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_reviews_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
    INDEX `idx_reviews_product` (`product_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
