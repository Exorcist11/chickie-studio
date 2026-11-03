package com.chickiestudio.payment.controller;

import com.chickiestudio.payment.dto.CollectPaymentRequest;
import com.chickiestudio.payment.dto.PaymentResponse;
import com.chickiestudio.payment.dto.RefundPaymentRequest;
import com.chickiestudio.payment.dto.RefundPaymentResponse;
import com.chickiestudio.payment.dto.VoidPaymentRequest;
import com.chickiestudio.payment.service.PaymentService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminPaymentControllerPojoTest {

    @Mock
    private PaymentService paymentService;

    @InjectMocks
    private AdminPaymentController adminPaymentController;

    @Test
    @DisplayName("AdminPaymentController - Phủ các nhánh fallback username khi authentication hoặc authentication.getName() là null")
    void fallbackBranches() {
        when(paymentService.collectPayment(any(), eq("STAFF"))).thenReturn(PaymentResponse.builder().build());
        adminPaymentController.collectPayment(CollectPaymentRequest.builder().build(), null);

        Authentication authWithNullName = mock(Authentication.class);
        when(authWithNullName.getName()).thenReturn(null);
        adminPaymentController.collectPayment(CollectPaymentRequest.builder().build(), authWithNullName);

        when(paymentService.refundDeposit(any(), eq("STAFF"))).thenReturn(RefundPaymentResponse.builder().build());
        adminPaymentController.refundDeposit(RefundPaymentRequest.builder().build(), null);
        adminPaymentController.refundDeposit(RefundPaymentRequest.builder().build(), authWithNullName);

        when(paymentService.voidPayment(eq(1L), any(), eq("ADMIN"))).thenReturn(PaymentResponse.builder().build());
        adminPaymentController.voidPayment(1L, new VoidPaymentRequest("Ly do"), null);
        adminPaymentController.voidPayment(1L, new VoidPaymentRequest("Ly do"), authWithNullName);
    }
}
