-- Migration V15: Create payments table for deposit and rental fee tracking (PAY-001 & PAY-002)
-- Description: Quản lý giao dịch thanh toán, tiền cọc, tiền thuê và lịch sử hủy phiếu (Void)

CREATE TABLE `payments` (
    `id` BIGINT AUTO_INCREMENT PRIMARY KEY,
    `payment_code` VARCHAR(50) NOT NULL UNIQUE,
    `booking_id` BIGINT NOT NULL,
    `transaction_type` VARCHAR(30) NOT NULL, -- DEPOSIT, RENTAL_FEE, SURCHARGE, REFUND
    `payment_method` VARCHAR(30) NOT NULL,   -- CASH, BANK_TRANSFER, VNPAY, MOMO
    `amount` DECIMAL(12,2) NOT NULL,
    `status` VARCHAR(30) NOT NULL DEFAULT 'SUCCESS', -- SUCCESS, VOID
    `bank_transaction_id` VARCHAR(100) NULL,
    `note` VARCHAR(500) NULL,
    `created_by` VARCHAR(50) NOT NULL,
    `voided_by` VARCHAR(50) NULL,
    `void_reason` VARCHAR(255) NULL,
    `voided_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_payments_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
    INDEX `idx_payments_booking` (`booking_id`),
    INDEX `idx_payments_code` (`payment_code`),
    INDEX `idx_payments_booking_type_status` (`booking_id`, `transaction_type`, `status`),
    INDEX `idx_payments_type_status` (`transaction_type`, `status`),
    INDEX `idx_payments_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
