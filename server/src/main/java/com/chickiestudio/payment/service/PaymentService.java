package com.chickiestudio.payment.service;

import com.chickiestudio.payment.dto.BookingPaymentSummaryResponse;
import com.chickiestudio.payment.dto.CollectPaymentRequest;
import com.chickiestudio.payment.dto.DepositBalanceResponse;
import com.chickiestudio.payment.dto.PaymentResponse;
import com.chickiestudio.payment.dto.RefundPaymentRequest;
import com.chickiestudio.payment.dto.RefundPaymentResponse;
import com.chickiestudio.payment.dto.VoidPaymentRequest;

/**
 * Service xử lý nghiệp vụ thanh toán, thu cọc, hoàn trả cọc và hủy phiếu thu (PAY-001, PAY-002).
 */
public interface PaymentService {

    /**
     * Ghi nhận một khoản thanh toán (cọc hoặc tiền thuê) cho đơn hàng.
     */
    PaymentResponse collectPayment(CollectPaymentRequest request, String currentUsername);

    /**
     * Lấy tóm tắt tình hình tài chính và toàn bộ lịch sử phiếu thu/chi của một đơn hàng.
     */
    BookingPaymentSummaryResponse getBookingPaymentSummary(Long bookingId);

    /**
     * Lấy số dư cọc khả dụng để hoàn trả cho khách hàng (PAY-002).
     */
    DepositBalanceResponse getDepositBalance(Long bookingId);

    /**
     * Thực hiện thủ tục hoàn trả tiền cọc cho khách và khép đơn COMPLETED (PAY-002).
     */
    RefundPaymentResponse refundDeposit(RefundPaymentRequest request, String currentUsername);

    /**
     * Hủy phiếu thu hoặc chi nhập sai (chỉ dành cho Admin).
     */
    PaymentResponse voidPayment(Long paymentId, VoidPaymentRequest request, String currentUsername);
}
