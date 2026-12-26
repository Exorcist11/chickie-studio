-- Migration V22: Đơn thuê nhóm kỷ yếu (BOK-008)
ALTER TABLE `bookings`
    ADD COLUMN `is_group_order` BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN `group_name` VARCHAR(100) NULL;
ALTER TABLE `booking_items`
    ADD COLUMN `member_name` VARCHAR(100) NULL,
    ADD COLUMN `member_phone` VARCHAR(20) NULL;
