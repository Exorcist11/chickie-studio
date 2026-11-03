package com.chickiestudio.payment.entity;

/**
 * Trạng thái của biên bản phụ phí / hư hỏng (PAY-003).
 */
public enum DamageStatus {
    ACTIVE,    // Đang có hiệu lực (được tính vào tổng khấu trừ hoàn cọc)
    VOID,      // Đã bị hủy bỏ bởi Admin (lập sai, nhầm lẫn)
    DISPUTED   // Đang trong quá trình khiếu nại / xem xét bởi quản trị viên
}
