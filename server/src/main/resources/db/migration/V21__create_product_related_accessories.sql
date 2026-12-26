-- Migration V21: Gợi ý phụ kiện đi kèm (CAT-007)
CREATE TABLE `product_related_accessories` (
    `product_id` BIGINT NOT NULL,
    `accessory_product_id` BIGINT NOT NULL,
    PRIMARY KEY (`product_id`, `accessory_product_id`),
    CONSTRAINT `fk_rel_main_prod` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_rel_acc_prod` FOREIGN KEY (`accessory_product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tách phụ kiện khỏi nhóm trang phục (CAT-007 BR-01)
UPDATE `categories` SET `type` = 'ACCESSORY' WHERE `slug` = 'phu-kien';
