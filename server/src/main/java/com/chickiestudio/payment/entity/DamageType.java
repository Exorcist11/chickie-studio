package com.chickiestudio.payment.entity;

/**
 * Phân loại các khoản phụ phí và hư hỏng của đơn đặt thuê (PAY-003).
 */
public enum DamageType {
    LATE_RETURN,      // Phạt trả đồ trễ hạn so với ngày hẹn trả
    STAIN_HEAVY,      // Vết bẩn nặng cần giặt khô tẩy điểm chuyên dụng
    TORN_SEAM,        // Đứt chỉ, sút gấu váy, mất cúc áo
    LOST_ACCESSORY,   // Mất phụ kiện đi kèm (nơ, cà vạt, cap lens, dây đeo)
    MAJOR_DAMAGE,     // Rách vải không thể phục hồi, cháy, biến dạng sản phẩm
    HARDWARE_DAMAGE   // Hư hỏng máy ảnh, lens trầy xước, kẹt gương lật cơ khí
}
