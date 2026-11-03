package com.chickiestudio.payment.entity;

/**
 * Loại giao dịch thanh toán (PAY-001 & PAY-002 & PAY-003).
 */
public enum TransactionType {
    DEPOSIT,        // Tiền cọc giữ đồ (Ký quỹ tạm giữ)
    RENTAL_FEE,     // Tiền thuê đồ (Doanh thu thuần)
    SURCHARGE,      // Phụ phí phát sinh (hư hại, trễ hạn)
    REFUND          // Chi hoàn trả tiền cọc
}
