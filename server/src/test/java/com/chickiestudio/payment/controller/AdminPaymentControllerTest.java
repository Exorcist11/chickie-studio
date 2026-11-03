package com.chickiestudio.payment.controller;

import com.chickiestudio.auth.security.JwtAuthenticationFilter;
import com.chickiestudio.auth.security.JwtTokenProvider;
import com.chickiestudio.auth.security.SecurityConfig;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.GlobalExceptionHandler;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.payment.dto.BookingPaymentSummaryResponse;
import com.chickiestudio.payment.dto.CollectPaymentRequest;
import com.chickiestudio.payment.dto.DepositBalanceResponse;
import com.chickiestudio.payment.dto.PaymentResponse;
import com.chickiestudio.payment.dto.RefundPaymentRequest;
import com.chickiestudio.payment.dto.RefundPaymentResponse;
import com.chickiestudio.payment.dto.VoidPaymentRequest;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.PaymentStatus;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.payment.service.PaymentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminPaymentController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, GlobalExceptionHandler.class})
class AdminPaymentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;


    @MockBean
    private PaymentService paymentService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    private final PaymentResponse sampleResponse = PaymentResponse.builder()
            .id(201L)
            .paymentCode("PAY-20261101-0001")
            .bookingId(100L)
            .bookingCode("BK20261101-001")
            .transactionType(TransactionType.DEPOSIT)
            .paymentMethod(PaymentMethod.BANK_TRANSFER)
            .amount(new BigDecimal("1000000.00"))
            .status(PaymentStatus.SUCCESS)
            .bankTransactionId("FT2630018902")
            .createdBy("linh_staff")
            .createdAt(LocalDateTime.now())
            .build();

    @Test
    @DisplayName("POST /api/admin/payments/collect - Nhân viên ghi nhận thu tiền thành công (201 Created)")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void collectPayment_staff_returns201() throws Exception {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(new BigDecimal("1000000.00"))
                .bankTransactionId("FT2630018902")
                .note("Cọc chuyển khoản VietQR")
                .build();

        when(paymentService.collectPayment(any(CollectPaymentRequest.class), eq("linh_staff")))
                .thenReturn(sampleResponse);

        mockMvc.perform(post("/api/admin/payments/collect")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.message").value("Ghi nhận thanh toán thành công"))
                .andExpect(jsonPath("$.data.paymentCode").value("PAY-20261101-0001"))
                .andExpect(jsonPath("$.data.amount").value(1000000.00));
    }

    @Test
    @DisplayName("POST /api/admin/payments/collect - Thiếu trường bắt buộc hoặc số tiền <= 0 -> 400 Bad Request")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void collectPayment_validationError_returns400() throws Exception {
        CollectPaymentRequest invalidRequest = CollectPaymentRequest.builder()
                .bookingId(null) // Thiếu
                .amount(new BigDecimal("-50000.00")) // Số âm
                .build();

        mockMvc.perform(post("/api/admin/payments/collect")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    @DisplayName("POST /api/admin/payments/collect - Chưa đăng nhập -> 401 Unauthorized")
    void collectPayment_unauthorized_returns401() throws Exception {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1000000.00"))
                .build();

        mockMvc.perform(post("/api/admin/payments/collect")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/admin/payments/booking/{bookingId} - Lấy tổng hợp tài chính thành công (200 OK)")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void getBookingPaymentSummary_success() throws Exception {
        BookingPaymentSummaryResponse summary = BookingPaymentSummaryResponse.builder()
                .bookingId(100L)
                .bookingCode("BK20261101-001")
                .bookingStatus(BookingStatus.DEPOSITED)
                .totalRentalPrice(new BigDecimal("1200000.00"))
                .paidRentalPrice(BigDecimal.ZERO)
                .remainingRentalPrice(new BigDecimal("1200000.00"))
                .isRentalPaidInFull(false)
                .totalDepositPrice(new BigDecimal("1000000.00"))
                .paidDepositPrice(new BigDecimal("1000000.00"))
                .remainingDepositPrice(BigDecimal.ZERO)
                .isDepositPaidInFull(true)
                .totalPaidAmount(new BigDecimal("1000000.00"))
                .payments(List.of(sampleResponse))
                .build();

        when(paymentService.getBookingPaymentSummary(100L)).thenReturn(summary);

        mockMvc.perform(get("/api/admin/payments/booking/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.bookingCode").value("BK20261101-001"))
                .andExpect(jsonPath("$.data.isDepositPaidInFull").value(true))
                .andExpect(jsonPath("$.data.payments.length()").value(1));
    }

    @Test
    @DisplayName("POST /api/admin/payments/{id}/void - Admin hủy phiếu thu thành công (200 OK)")
    @WithMockUser(username = "admin_chickie", roles = {"ADMIN"})
    void voidPayment_admin_returns200() throws Exception {
        VoidPaymentRequest request = new VoidPaymentRequest("Nhân viên nhập thừa một số 0");

        PaymentResponse voidedResponse = PaymentResponse.builder()
                .id(201L)
                .status(PaymentStatus.VOID)
                .voidedBy("admin_chickie")
                .voidReason("Nhân viên nhập thừa một số 0")
                .build();

        when(paymentService.voidPayment(eq(201L), any(VoidPaymentRequest.class), eq("admin_chickie")))
                .thenReturn(voidedResponse);

        mockMvc.perform(post("/api/admin/payments/201/void")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.message").value("Hủy phiếu thu thành công"))
                .andExpect(jsonPath("$.data.status").value("VOID"));
    }

    @Test
    @DisplayName("POST /api/admin/payments/{id}/void - Nhân viên thường STAFF cố hủy phiếu -> 403 Forbidden (BR-04)")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void voidPayment_staff_returns403() throws Exception {
        VoidPaymentRequest request = new VoidPaymentRequest("Nhân viên muốn tự hủy");

        mockMvc.perform(post("/api/admin/payments/201/void")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("POST /api/admin/payments/{id}/void - Lý do hủy quá ngắn (< 5 ký tự) -> 400 Bad Request")
    @WithMockUser(username = "admin_chickie", roles = {"ADMIN"})
    void voidPayment_invalidReason_returns400() throws Exception {
        VoidPaymentRequest request = new VoidPaymentRequest("Sai"); // 3 ký tự

        mockMvc.perform(post("/api/admin/payments/201/void")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    // ==========================================
    // CÁC TEST CASES CHO PAY-002 (HOÀN TRẢ TIỀN CỌC)
    // ==========================================

    @Test
    @DisplayName("GET /api/admin/payments/deposit-balance/{bookingId} - Lấy số dư cọc thành công (200 OK)")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void getDepositBalance_staff_returns200() throws Exception {
        DepositBalanceResponse balanceResponse = DepositBalanceResponse.builder()
                .bookingId(100L)
                .bookingCode("BK20261101-001")
                .bookingStatus(BookingStatus.RETURNED)
                .totalDepositCollected(new BigDecimal("1000000.00"))
                .totalPreviousRefunded(BigDecimal.ZERO)
                .netAvailableRefund(new BigDecimal("1000000.00"))
                .customerName("Nguyễn Văn A")
                .customerPhone("0987654321")
                .customerEmail("khachhang@gmail.com")
                .build();

        when(paymentService.getDepositBalance(100L)).thenReturn(balanceResponse);

        mockMvc.perform(get("/api/admin/payments/deposit-balance/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.bookingCode").value("BK20261101-001"))
                .andExpect(jsonPath("$.data.bookingStatus").value("RETURNED"))
                .andExpect(jsonPath("$.data.totalDepositCollected").value(1000000.00))
                .andExpect(jsonPath("$.data.netAvailableRefund").value(1000000.00))
                .andExpect(jsonPath("$.data.customerName").value("Nguyễn Văn A"));
    }

    @Test
    @DisplayName("GET /api/admin/payments/deposit-balance/{bookingId} - Chưa đăng nhập -> 401 Unauthorized")
    void getDepositBalance_unauthorized_returns401() throws Exception {
        mockMvc.perform(get("/api/admin/payments/deposit-balance/100"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("POST /api/admin/payments/refund - Nhân viên hoàn tiền cọc thành công (200 OK)")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void refundDeposit_staff_returns200() throws Exception {
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1000000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .note("Khách trả đồ đủ")
                .build();

        RefundPaymentResponse refundResponse = RefundPaymentResponse.builder()
                .paymentId(301L)
                .paymentCode("PAY-20261101-0002")
                .bookingId(100L)
                .bookingCode("BK20261101-001")
                .transactionType(TransactionType.REFUND)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1000000.00"))
                .status(PaymentStatus.SUCCESS)
                .bookingStatus(BookingStatus.COMPLETED)
                .refundedAt(LocalDateTime.now())
                .build();

        when(paymentService.refundDeposit(any(RefundPaymentRequest.class), eq("linh_staff")))
                .thenReturn(refundResponse);

        mockMvc.perform(post("/api/admin/payments/refund")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.message").value("Hoàn tiền cọc và hoàn tất đơn hàng thành công"))
                .andExpect(jsonPath("$.data.bookingStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.data.amount").value(1000000.00))
                .andExpect(jsonPath("$.data.transactionType").value("REFUND"));
    }

    @Test
    @DisplayName("POST /api/admin/payments/refund - Payload thiếu trường bắt buộc -> 400 Bad Request")
    @WithMockUser(username = "linh_staff", roles = {"STAFF"})
    void refundDeposit_validationError_returns400() throws Exception {
        RefundPaymentRequest invalidRequest = RefundPaymentRequest.builder()
                .bookingId(null) // Thiếu bookingId
                .refundAmount(BigDecimal.ZERO) // Số tiền <= 0
                .paymentMethod(null) // Thiếu phương thức
                .build();

        mockMvc.perform(post("/api/admin/payments/refund")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    @DisplayName("POST /api/admin/payments/refund - Chưa đăng nhập -> 401 Unauthorized")
    void refundDeposit_unauthorized_returns401() throws Exception {
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1000000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .build();

        mockMvc.perform(post("/api/admin/payments/refund")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

}
