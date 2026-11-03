package com.chickiestudio.payment.entity;

/**
 * Hình thức thanh toán (PAY-001 & PAY-004 & PAY-005).
 */
public enum PaymentMethod {
    CASH,           // Tiền mặt tại quầy
    BANK_TRANSFER,  // Chuyển khoản ngân hàng (VietQR / Napas247)
    VNPAY,          // Cổng thanh toán trực tuyến VNPay
    MOMO            // Cổng thanh toán trực tuyến MoMo
}
