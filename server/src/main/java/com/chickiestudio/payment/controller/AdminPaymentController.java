package com.chickiestudio.payment.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.payment.dto.BookingPaymentSummaryResponse;
import com.chickiestudio.payment.dto.CollectPaymentRequest;
import com.chickiestudio.payment.dto.DepositBalanceResponse;
import com.chickiestudio.payment.dto.PaymentResponse;
import com.chickiestudio.payment.dto.RefundPaymentRequest;
import com.chickiestudio.payment.dto.RefundPaymentResponse;
import com.chickiestudio.payment.dto.VoidPaymentRequest;
import com.chickiestudio.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST Controller quản lý giao dịch thanh toán, thu tiền cọc, hoàn tiền cọc và hủy phiếu thu/chi (PAY-001, PAY-002).
 */
@RestController
@RequestMapping("/api/admin/payments")
@RequiredArgsConstructor
public class AdminPaymentController {

    private final PaymentService paymentService;

    @PostMapping("/collect")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<PaymentResponse>> collectPayment(
            @Valid @RequestBody CollectPaymentRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "STAFF";

        PaymentResponse response = paymentService.collectPayment(request, username);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Ghi nhận thanh toán thành công", response));
    }

    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<BookingPaymentSummaryResponse>> getBookingPaymentSummary(
            @PathVariable Long bookingId
    ) {
        BookingPaymentSummaryResponse response = paymentService.getBookingPaymentSummary(bookingId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/deposit-balance/{bookingId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<DepositBalanceResponse>> getDepositBalance(
            @PathVariable Long bookingId
    ) {
        DepositBalanceResponse response = paymentService.getDepositBalance(bookingId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/refund")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<RefundPaymentResponse>> refundDeposit(
            @Valid @RequestBody RefundPaymentRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "STAFF";

        RefundPaymentResponse response = paymentService.refundDeposit(request, username);
        return ResponseEntity.status(HttpStatus.OK)
                .body(ApiResponse.success("Hoàn tiền cọc và hoàn tất đơn hàng thành công", response));
    }

    @PostMapping("/{id}/void")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<PaymentResponse>> voidPayment(
            @PathVariable Long id,
            @Valid @RequestBody VoidPaymentRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "ADMIN";

        PaymentResponse response = paymentService.voidPayment(id, request, username);
        return ResponseEntity.ok(ApiResponse.success("Hủy phiếu thu thành công", response));
    }
}
