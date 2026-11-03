package com.chickiestudio.payment.entity;

/**
 * Trạng thái của phiếu thanh toán (PAY-001).
 */
public enum PaymentStatus {
    SUCCESS,        // Ghi nhận thành công, có hiệu lực tài chính
    VOID            // Đã bị Admin hủy do sai sót (Audit Trail)
}
