package com.chickiestudio.payment.service;

import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.ParameterizedTest;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.entity.BookingStatusHistory;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.booking.repository.BookingStatusHistoryRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.payment.dto.BookingPaymentSummaryResponse;
import com.chickiestudio.payment.dto.CollectPaymentRequest;
import com.chickiestudio.payment.dto.DepositBalanceResponse;
import com.chickiestudio.payment.dto.PaymentResponse;
import com.chickiestudio.payment.dto.RefundPaymentRequest;
import com.chickiestudio.payment.dto.RefundPaymentResponse;
import com.chickiestudio.payment.dto.VoidPaymentRequest;
import com.chickiestudio.payment.entity.Payment;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.PaymentStatus;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.payment.mapper.PaymentMapper;
import com.chickiestudio.payment.repository.BookingDamageRepository;
import com.chickiestudio.payment.repository.PaymentRepository;
import com.chickiestudio.payment.service.impl.PaymentServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private BookingStatusHistoryRepository bookingStatusHistoryRepository;

    @Mock
    private BookingDamageRepository bookingDamageRepository;

    @Mock
    private EmailNotificationService emailNotificationService;

    @Mock
    private PaymentMapper paymentMapper;

    @InjectMocks
    private PaymentServiceImpl paymentService;

    private Booking sampleBooking;

    @BeforeEach
    void setUp() {
        sampleBooking = Booking.builder()
                .id(100L)
                .bookingCode("BK20261101-001")
                .customerName("Nguyễn Văn A")
                .customerPhone("0987654321")
                .customerEmail("khachhang@gmail.com")
                .status(BookingStatus.PENDING)
                .totalRentalPrice(new BigDecimal("1200000.00"))
                .totalDepositPrice(new BigDecimal("1000000.00"))
                .holdExpiresAt(LocalDateTime.now().plusHours(2))
                .build();
    }

    @Test
    @DisplayName("collectPayment - Thu đủ 100% tiền cọc -> Chuyển đơn sang DEPOSITED, xóa hạn giữ chỗ và gửi email")
    void collectPayment_deposit_full_success() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(new BigDecimal("1000000.00"))
                .bankTransactionId("FT2630018902")
                .note("Cọc chuyển khoản VietQR")
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(paymentRepository.findByPaymentCode(any())).thenReturn(Optional.empty());

        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> {
            Payment p = invocation.getArgument(0);
            p.setId(201L);
            return p;
        });

        PaymentResponse mockResponse = PaymentResponse.builder()
                .id(201L)
                .paymentCode("PAY-20261101-0001")
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .amount(new BigDecimal("1000000.00"))
                .status(PaymentStatus.SUCCESS)
                .build();
        when(paymentMapper.toResponse(any(Payment.class))).thenReturn(mockResponse);

        PaymentResponse result = paymentService.collectPayment(request, "linh_staff");

        assertThat(result).isNotNull();
        assertThat(result.getAmount()).isEqualByComparingTo("1000000.00");
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.DEPOSITED);
        assertThat(sampleBooking.getHoldExpiresAt()).isNull();

        verify(bookingRepository).save(sampleBooking);
        verify(bookingStatusHistoryRepository).save(any(BookingStatusHistory.class));
        verify(emailNotificationService).sendDepositReceived(sampleBooking);
    }

    @Test
    @DisplayName("collectPayment - Thu cọc 1 phần -> Giữ nguyên PENDING và ghi nhận Audit Trail")
    void collectPayment_deposit_partial_success() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("400000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.countByCreatedAtBetween(any(), any())).thenReturn(1L);

        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(202L).build());

        PaymentResponse result = paymentService.collectPayment(request, "linh_staff");

        assertThat(result).isNotNull();
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.PENDING);
        verify(emailNotificationService, never()).sendDepositReceived(any());
        verify(bookingStatusHistoryRepository).save(argThat(h -> "PARTIAL_PAYMENT".equals(h.getAction())));
    }

    @Test
    @DisplayName("collectPayment - Thu vượt số tiền cọc còn thiếu -> Ném lỗi BadRequestException (BR-05)")
    void collectPayment_deposit_exceedsRemaining() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1500000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);

        assertThatThrownBy(() -> paymentService.collectPayment(request, "linh_staff"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Số tiền thu không được vượt quá số tiền cọc còn thiếu");
    }

    @Test
    @DisplayName("collectPayment - Đơn đã thu đủ cọc từ trước mà vẫn thu tiếp cọc -> Ném lỗi BadRequestException")
    void collectPayment_deposit_alreadyPaidInFull() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("100000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);

        assertThatThrownBy(() -> paymentService.collectPayment(request, "linh_staff"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Đơn hàng đã thu đủ 100% tiền cọc");
    }

    @Test
    @DisplayName("collectPayment - Thu tiền thuê thành công -> Ghi log Audit Trail")
    void collectPayment_rentalFee_success() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.RENTAL_FEE)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1200000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(203L).build());

        PaymentResponse result = paymentService.collectPayment(request, "linh_staff");

        assertThat(result).isNotNull();
        verify(bookingStatusHistoryRepository).save(argThat(h -> "PAYMENT_COLLECTED".equals(h.getAction())));
    }

    @Test
    @DisplayName("collectPayment - Thu vượt số tiền thuê còn thiếu -> Ném lỗi BadRequestException (BR-05)")
    void collectPayment_rentalFee_exceedsRemaining() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.RENTAL_FEE)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1500000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);

        assertThatThrownBy(() -> paymentService.collectPayment(request, "linh_staff"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Số tiền thu không được vượt quá số tiền thuê còn thiếu");
    }

    @Test
    @DisplayName("collectPayment - Đơn đã hủy CANCELLED -> Chặn thu tiền")
    void collectPayment_cancelledBooking() {
        sampleBooking.setStatus(BookingStatus.CANCELLED);
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("500000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        assertThatThrownBy(() -> paymentService.collectPayment(request, "linh_staff"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Không thể ghi nhận thanh toán cho đơn hàng đã bị hủy");
    }

    @Test
    @DisplayName("collectPayment - Đơn đã hoàn tất COMPLETED -> Chặn thu tiền")
    void collectPayment_completedBooking() {
        sampleBooking.setStatus(BookingStatus.COMPLETED);
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.RENTAL_FEE)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("500000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        assertThatThrownBy(() -> paymentService.collectPayment(request, "linh_staff"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Không thể ghi nhận thanh toán cho đơn hàng đã hoàn tất");
    }

    @Test
    @DisplayName("getBookingPaymentSummary - Tính toán chính xác lũy kế cọc, tiền thuê và tình trạng thanh toán")
    void getBookingPaymentSummary_success() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.findByBookingIdOrderByCreatedAtDesc(100L)).thenReturn(List.of());
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1200000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("500000.00"));

        BookingPaymentSummaryResponse response = paymentService.getBookingPaymentSummary(100L);

        assertThat(response).isNotNull();
        assertThat(response.getPaidRentalPrice()).isEqualByComparingTo("1200000.00");
        assertThat(response.getRemainingRentalPrice()).isEqualByComparingTo("0.00");
        assertThat(response.isRentalPaidInFull()).isTrue();

        assertThat(response.getPaidDepositPrice()).isEqualByComparingTo("500000.00");
        assertThat(response.getRemainingDepositPrice()).isEqualByComparingTo("500000.00");
        assertThat(response.isDepositPaidInFull()).isFalse();

        assertThat(response.getTotalPaidAmount()).isEqualByComparingTo("1700000.00");
    }

    @Test
    @DisplayName("voidPayment - Hủy phiếu cọc khi đơn đang DEPOSITED dẫn đến thiếu cọc -> Lùi đơn về CONFIRMED (BR-07)")
    void voidPayment_deposit_revertsToConfirmed() {
        sampleBooking.setStatus(BookingStatus.DEPOSITED);
        Payment payment = Payment.builder()
                .id(201L)
                .paymentCode("PAY-20261101-0001")
                .booking(sampleBooking)
                .transactionType(TransactionType.DEPOSIT)
                .amount(new BigDecimal("1000000.00"))
                .status(PaymentStatus.SUCCESS)
                .build();

        VoidPaymentRequest request = new VoidPaymentRequest("Nhân viên nhập thừa số tiền");

        when(paymentRepository.findById(201L)).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(invocation -> invocation.getArgument(0));
        // Sau khi void, tổng cọc hợp lệ còn lại là 0
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(201L).status(PaymentStatus.VOID).build());

        PaymentResponse result = paymentService.voidPayment(201L, request, "admin_chickie");

        assertThat(result).isNotNull();
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.VOID);
        assertThat(payment.getVoidedBy()).isEqualTo("admin_chickie");
        assertThat(payment.getVoidReason()).isEqualTo("Nhân viên nhập thừa số tiền");
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.CONFIRMED);

        verify(bookingRepository).save(sampleBooking);
        verify(bookingStatusHistoryRepository).save(argThat(h -> "PAYMENT_VOIDED".equals(h.getAction())));
    }

    @Test
    @DisplayName("voidPayment - Đơn hàng đã bàn giao DELIVERED -> Chặn Void phiếu thu (BR-06)")
    void voidPayment_deliveredBooking_shouldThrowBadRequest() {
        sampleBooking.setStatus(BookingStatus.DELIVERED);
        Payment payment = Payment.builder()
                .id(201L)
                .paymentCode("PAY-20261101-0001")
                .booking(sampleBooking)
                .status(PaymentStatus.SUCCESS)
                .build();

        VoidPaymentRequest request = new VoidPaymentRequest("Nhân viên bấm nhầm");

        when(paymentRepository.findById(201L)).thenReturn(Optional.of(payment));

        assertThatThrownBy(() -> paymentService.voidPayment(201L, request, "admin_chickie"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Không thể hủy phiếu thu của đơn hàng đã bàn giao đồ");
    }

    @Test
    @DisplayName("voidPayment - Phiếu thu đã bị hủy từ trước -> Chặn Void lần 2")
    void voidPayment_alreadyVoid() {
        Payment payment = Payment.builder()
                .id(201L)
                .status(PaymentStatus.VOID)
                .build();

        VoidPaymentRequest request = new VoidPaymentRequest("Hủy tiếp");

        when(paymentRepository.findById(201L)).thenReturn(Optional.of(payment));

        assertThatThrownBy(() -> paymentService.voidPayment(201L, request, "admin_chickie"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Phiếu thanh toán này đã bị hủy trước đó");
    }

    @Test
    @DisplayName("collectPayment - Đơn hàng không tồn tại -> Ném ResourceNotFoundException")
    void collectPayment_bookingNotFound() {
        CollectPaymentRequest request = CollectPaymentRequest.builder().bookingId(999L).build();
        when(bookingRepository.findById(999L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> paymentService.collectPayment(request, "staff"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("getBookingPaymentSummary - Đơn hàng không tồn tại -> Ném ResourceNotFoundException")
    void getBookingPaymentSummary_bookingNotFound() {
        when(bookingRepository.findById(999L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> paymentService.getBookingPaymentSummary(999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("voidPayment - Phiếu thanh toán không tồn tại -> Ném ResourceNotFoundException")
    void voidPayment_paymentNotFound() {
        VoidPaymentRequest request = new VoidPaymentRequest("Lý do hủy hợp lệ");
        when(paymentRepository.findById(999L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> paymentService.voidPayment(999L, request, "admin"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("voidPayment - Đơn hàng RETURNED hoặc COMPLETED -> Chặn Void")
    void voidPayment_returnedOrCompleted_shouldThrowBadRequest() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        Payment payment = Payment.builder().id(201L).booking(sampleBooking).status(PaymentStatus.SUCCESS).build();
        when(paymentRepository.findById(201L)).thenReturn(Optional.of(payment));
        VoidPaymentRequest request = new VoidPaymentRequest("Lý do hủy hợp lệ");
        assertThatThrownBy(() -> paymentService.voidPayment(201L, request, "admin"))
                .isInstanceOf(BadRequestException.class);

        sampleBooking.setStatus(BookingStatus.COMPLETED);
        assertThatThrownBy(() -> paymentService.voidPayment(201L, request, "admin"))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("voidPayment - Hủy phiếu thu tiền thuê RENTAL_FEE thành công")
    void voidPayment_rentalFee_success() {
        sampleBooking.setStatus(BookingStatus.CONFIRMED);
        Payment payment = Payment.builder()
                .id(205L)
                .paymentCode("PAY-20261101-0005")
                .booking(sampleBooking)
                .transactionType(TransactionType.RENTAL_FEE)
                .amount(new BigDecimal("500000.00"))
                .status(PaymentStatus.SUCCESS)
                .build();
        VoidPaymentRequest request = new VoidPaymentRequest("Nhập nhầm tiền thuê");
        when(paymentRepository.findById(205L)).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(205L).status(PaymentStatus.VOID).build());

        PaymentResponse res = paymentService.voidPayment(205L, request, "admin");
        assertThat(res.getStatus()).isEqualTo(PaymentStatus.VOID);
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("voidPayment - Hủy phiếu cọc nhưng số cọc còn lại vẫn đủ 100% -> Giữ nguyên DEPOSITED")
    void voidPayment_deposit_stillSufficient() {
        sampleBooking.setStatus(BookingStatus.DEPOSITED);
        Payment payment = Payment.builder()
                .id(201L)
                .paymentCode("PAY-20261101-0001")
                .booking(sampleBooking)
                .transactionType(TransactionType.DEPOSIT)
                .amount(new BigDecimal("200000.00"))
                .status(PaymentStatus.SUCCESS)
                .build();
        VoidPaymentRequest request = new VoidPaymentRequest("Nhập nhầm 200k");
        when(paymentRepository.findById(201L)).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(201L).status(PaymentStatus.VOID).build());

        paymentService.voidPayment(201L, request, "admin");
        verify(bookingRepository, never()).save(any());
    }

    @Test
    @DisplayName("collectPayment - Đơn đang CONFIRMED thu đủ cọc -> Chuyển DEPOSITED; Email lỗi không làm fail transaction")
    void collectPayment_fromConfirmed_emailFails_stillSuccess() {
        sampleBooking.setStatus(BookingStatus.CONFIRMED);
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.DEPOSIT)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1000000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(201L).build());
        doThrow(new RuntimeException("Mail server down")).when(emailNotificationService).sendDepositReceived(any());

        PaymentResponse res = paymentService.collectPayment(request, "staff");
        assertThat(res).isNotNull();
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.DEPOSITED);
    }

    @Test
    @DisplayName("collectPayment - Tự động tăng sequence khi mã code bị trùng")
    void collectPayment_duplicateCodeRetries() {
        CollectPaymentRequest request = CollectPaymentRequest.builder()
                .bookingId(100L)
                .transactionType(TransactionType.RENTAL_FEE)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("500000.00"))
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.countByCreatedAtBetween(any(), any())).thenReturn(1L);
        when(paymentRepository.findByPaymentCode(any()))
                .thenReturn(Optional.of(Payment.builder().build()))
                .thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(208L).build());

        PaymentResponse res = paymentService.collectPayment(request, "staff");
        assertThat(res).isNotNull();
    }

    // ==========================================
    // CÁC TEST CASES CHO PAY-002 (HOÀN TRẢ TIỀN CỌC)
    // ==========================================

    @Test
    @DisplayName("getDepositBalance - Lấy số dư cọc khả dụng thành công")
    void getDepositBalance_success() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);

        DepositBalanceResponse response = paymentService.getDepositBalance(100L);

        assertThat(response).isNotNull();
        assertThat(response.getBookingId()).isEqualTo(100L);
        assertThat(response.getTotalDepositCollected()).isEqualByComparingTo("1000000.00");
        assertThat(response.getTotalPreviousRefunded()).isEqualByComparingTo("0.00");
        assertThat(response.getNetAvailableRefund()).isEqualByComparingTo("1000000.00");
        assertThat(response.getCustomerName()).isEqualTo("Nguyễn Văn A");
    }

    @Test
    @DisplayName("getDepositBalance - Đơn không tồn tại -> ResourceNotFoundException")
    void getDepositBalance_notFound() {
        when(bookingRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> paymentService.getDepositBalance(999L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Không tìm thấy đơn đặt thuê với ID: 999");
    }

    @Test
    @DisplayName("refundDeposit - Hoàn cọc 100% tiền mặt thành công -> Đơn đổi sang COMPLETED, gửi mail")
    void refundDeposit_cash_full_success() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1000000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .note("Khách trả đồ nguyên vẹn")
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(paymentRepository.findByPaymentCode(any())).thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));

        RefundPaymentResponse mockResponse = RefundPaymentResponse.builder()
                .paymentId(301L)
                .bookingId(100L)
                .transactionType(TransactionType.REFUND)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1000000.00"))
                .status(PaymentStatus.SUCCESS)
                .bookingStatus(BookingStatus.COMPLETED)
                .build();
        when(paymentMapper.toRefundResponse(any())).thenReturn(mockResponse);

        RefundPaymentResponse result = paymentService.refundDeposit(request, "staff_linh");

        assertThat(result).isNotNull();
        assertThat(result.getAmount()).isEqualByComparingTo("1000000.00");
        assertThat(result.getBookingStatus()).isEqualTo(BookingStatus.COMPLETED);
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.COMPLETED);

        verify(bookingRepository).save(sampleBooking);
        verify(bookingStatusHistoryRepository).save(any(BookingStatusHistory.class));
        verify(emailNotificationService).sendDepositRefunded(eq(sampleBooking), any(), any(), any(), eq("CASH"), any());
    }

    @Test
    @DisplayName("refundDeposit - Hoàn cọc chuyển khoản có khấu trừ thành công")
    void refundDeposit_bankTransfer_withDeduction_success() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("850000.00"))
                .deductionAmount(new BigDecimal("150000.00"))
                .deductionReason("Giặt vết bẩn cà phê")
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .bankName("Techcombank")
                .bankAccountNumber("1903123456")
                .bankAccountHolder("NGUYEN VAN A")
                .bankTransactionId("FT263009988")
                .note("Khách đồng ý trừ 150k")
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.countByCreatedAtBetween(any(), any())).thenReturn(1L);
        when(paymentRepository.findByPaymentCode(any())).thenReturn(Optional.empty());
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));

        RefundPaymentResponse mockResponse = RefundPaymentResponse.builder()
                .paymentId(302L)
                .bookingId(100L)
                .transactionType(TransactionType.REFUND)
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .amount(new BigDecimal("850000.00"))
                .status(PaymentStatus.SUCCESS)
                .bookingStatus(BookingStatus.COMPLETED)
                .build();
        when(paymentMapper.toRefundResponse(any())).thenReturn(mockResponse);

        RefundPaymentResponse result = paymentService.refundDeposit(request, "staff_linh");

        assertThat(result).isNotNull();
        assertThat(result.getAmount()).isEqualByComparingTo("850000.00");
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.COMPLETED);

        verify(emailNotificationService).sendDepositRefunded(
                eq(sampleBooking),
                eq(new BigDecimal("850000.00")),
                eq(new BigDecimal("150000.00")),
                eq("Giặt vết bẩn cà phê"),
                eq("BANK_TRANSFER"),
                contains("Techcombank")
        );
    }

    @Test
    @DisplayName("refundDeposit - Đơn chưa RETURNED (VD: Đang DELIVERED) -> BadRequestException (BR-01)")
    void refundDeposit_notReturned_throwsBadRequest() {
        sampleBooking.setStatus(BookingStatus.DELIVERED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1000000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        assertThatThrownBy(() -> paymentService.refundDeposit(request, "staff_linh"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Chỉ có thể hoàn cọc cho đơn hàng đã tiếp nhận đồ trả về (RETURNED)");
    }

    @Test
    @DisplayName("refundDeposit - Số dư cọc khả dụng bằng 0 -> BadRequestException")
    void refundDeposit_noAvailableRefund_throwsBadRequest() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("500000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));

        assertThatThrownBy(() -> paymentService.refundDeposit(request, "staff_linh"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Đơn hàng không có số dư cọc khả dụng để hoàn trả");
    }

    @Test
    @DisplayName("refundDeposit - Số tiền hoàn vượt quá số dư cọc khả dụng -> BadRequestException (BR-02)")
    void refundDeposit_amountExceedsAvailable_throwsBadRequest() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1500000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);

        assertThatThrownBy(() -> paymentService.refundDeposit(request, "staff_linh"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Số tiền hoàn không được vượt quá số dư cọc khả dụng");
    }

    @Test
    @DisplayName("refundDeposit - Chọn BANK_TRANSFER nhưng thiếu thông tin ngân hàng -> BadRequestException (BR-05)")
    void refundDeposit_bankTransfer_missingInfo_throwsBadRequest() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1000000.00"))
                .paymentMethod(PaymentMethod.BANK_TRANSFER)
                .bankName("")
                .bankAccountNumber("123456")
                .bankAccountHolder("NGUYEN VAN A")
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);

        assertThatThrownBy(() -> paymentService.refundDeposit(request, "staff_linh"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng nhận tiền");
    }

    @Test
    @DisplayName("refundDeposit - Gửi email thất bại không làm fail giao dịch hoàn cọc")
    void refundDeposit_emailFails_stillSuccess() {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        RefundPaymentRequest request = RefundPaymentRequest.builder()
                .bookingId(100L)
                .refundAmount(new BigDecimal("1000000.00"))
                .paymentMethod(PaymentMethod.CASH)
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000.00"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentMapper.toRefundResponse(any())).thenReturn(RefundPaymentResponse.builder().paymentId(303L).build());

        doThrow(new RuntimeException("Mail server down")).when(emailNotificationService)
                .sendDepositRefunded(any(), any(), any(), any(), any(), any());

        RefundPaymentResponse result = paymentService.refundDeposit(request, "staff_linh");

        assertThat(result).isNotNull();
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.COMPLETED);
    }

    @Test
    @DisplayName("voidPayment - Hủy phiếu REFUND khi đơn COMPLETED -> Đơn lùi về RETURNED (BR-08)")
    void voidPayment_refund_revertsToReturned() {
        sampleBooking.setStatus(BookingStatus.COMPLETED);
        Payment refundPayment = Payment.builder()
                .id(301L)
                .paymentCode("PAY-REF-001")
                .booking(sampleBooking)
                .transactionType(TransactionType.REFUND)
                .paymentMethod(PaymentMethod.CASH)
                .amount(new BigDecimal("1000000.00"))
                .status(PaymentStatus.SUCCESS)
                .build();

        VoidPaymentRequest request = new VoidPaymentRequest("Nhân viên chọn nhầm đơn hàng");

        when(paymentRepository.findById(301L)).thenReturn(Optional.of(refundPayment));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(i -> i.getArgument(0));
        when(paymentMapper.toResponse(any())).thenReturn(PaymentResponse.builder().id(301L).status(PaymentStatus.VOID).build());

        PaymentResponse response = paymentService.voidPayment(301L, request, "admin_user");

        assertThat(response).isNotNull();
        assertThat(refundPayment.getStatus()).isEqualTo(PaymentStatus.VOID);
        assertThat(sampleBooking.getStatus()).isEqualTo(BookingStatus.RETURNED);

        verify(bookingRepository).save(sampleBooking);
        verify(bookingStatusHistoryRepository).save(argThat(history ->
                history.getFromStatus() == BookingStatus.COMPLETED &&
                history.getToStatus() == BookingStatus.RETURNED &&
                "REFUND_VOIDED".equals(history.getAction())
        ));
    }

    @ParameterizedTest
    @CsvSource(value = {"NULL,123,A", "TCB,NULL,A", "TCB,' ',A", "TCB,123,NULL", "TCB,123,' '"}, nullValues = "NULL")
    @DisplayName("refundDeposit - Thiếu bất kỳ thông tin ngân hàng nào đều bị từ chối")
    void refundDeposit_bankTransfer_anyMissingField_throwsBadRequest(String bank, String number, String holder) {
        sampleBooking.setStatus(BookingStatus.RETURNED);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.DEPOSIT, PaymentStatus.SUCCESS))
                .thenReturn(new BigDecimal("1000000"));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(100L, TransactionType.REFUND, PaymentStatus.SUCCESS))
                .thenReturn(BigDecimal.ZERO);
        RefundPaymentRequest request = RefundPaymentRequest.builder().bookingId(100L).refundAmount(new BigDecimal("1000000"))
                .paymentMethod(PaymentMethod.BANK_TRANSFER).bankName(bank).bankAccountNumber(number).bankAccountHolder(holder).build();

        assertThatThrownBy(() -> paymentService.refundDeposit(request, "staff_linh")).isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("collectPayment - Tiền thuê đã thu đủ thì không thu thêm")
    void collectPayment_rentalAlreadyPaid_throwsBadRequest() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(anyLong(), any(), any())).thenReturn(new BigDecimal("1200000"));
        CollectPaymentRequest request = CollectPaymentRequest.builder().bookingId(100L).transactionType(TransactionType.RENTAL_FEE)
                .paymentMethod(PaymentMethod.CASH).amount(BigDecimal.TEN).build();

        assertThatThrownBy(() -> paymentService.collectPayment(request, "staff_linh")).isInstanceOf(BadRequestException.class);
    }
}
