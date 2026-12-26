-- Migration V26: Ưu đãi Học sinh - Sinh viên (CUS-004)
ALTER TABLE `bookings`
    ADD COLUMN `is_student_discount` BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN `student_card_image_url` VARCHAR(255) NULL;
