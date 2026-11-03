package com.chickiestudio.payment.service.impl;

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
import com.chickiestudio.payment.entity.DamageStatus;
import com.chickiestudio.payment.entity.Payment;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.PaymentStatus;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.payment.mapper.PaymentMapper;
import com.chickiestudio.payment.repository.BookingDamageRepository;
import com.chickiestudio.payment.repository.PaymentRepository;
import com.chickiestudio.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository bookingStatusHistoryRepository;
    private final BookingDamageRepository bookingDamageRepository;
    private final EmailNotificationService emailNotificationService;
    private final PaymentMapper paymentMapper;

    @Override
    @Transactional
    public PaymentResponse collectPayment(CollectPaymentRequest request, String currentUsername) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + request.getBookingId()));

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Không thể ghi nhận thanh toán cho đơn hàng đã bị hủy");
        }
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new BadRequestException("Không thể ghi nhận thanh toán cho đơn hàng đã hoàn tất");
        }

        // Kiểm tra số tiền hợp lệ theo từng loại giao dịch (BR-05)
        BigDecimal currentPaidDeposit = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                booking.getId(), TransactionType.DEPOSIT, PaymentStatus.SUCCESS
        );
        BigDecimal currentPaidRental = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                booking.getId(), TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS
        );

        if (request.getTransactionType() == TransactionType.DEPOSIT) {
            BigDecimal remainingDeposit = booking.getTotalDepositPrice().subtract(currentPaidDeposit);
            if (remainingDeposit.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Đơn hàng đã thu đủ 100% tiền cọc (Đã thu: " + currentPaidDeposit + " đ)");
            }
            if (request.getAmount().compareTo(remainingDeposit) > 0) {
                throw new BadRequestException("Số tiền thu không được vượt quá số tiền cọc còn thiếu (Tối đa: " + remainingDeposit + " đ)");
            }
        } else if (request.getTransactionType() == TransactionType.RENTAL_FEE) {
            BigDecimal remainingRental = booking.getTotalRentalPrice().subtract(currentPaidRental);
            if (remainingRental.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Đơn hàng đã thanh toán đủ 100% tiền thuê (Đã thu: " + currentPaidRental + " đ)");
            }
            if (request.getAmount().compareTo(remainingRental) > 0) {
                throw new BadRequestException("Số tiền thu không được vượt quá số tiền thuê còn thiếu (Tối đa: " + remainingRental + " đ)");
            }
        }

        String paymentCode = generatePaymentCode();

        Payment payment = Payment.builder()
                .paymentCode(paymentCode)
                .booking(booking)
                .transactionType(request.getTransactionType())
                .paymentMethod(request.getPaymentMethod())
                .amount(request.getAmount())
                .status(PaymentStatus.SUCCESS)
                .bankTransactionId(request.getBankTransactionId())
                .note(request.getNote())
                .createdBy(currentUsername)
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        // Xử lý chuyển trạng thái đơn hàng và Audit Trail sau khi thu tiền
        if (request.getTransactionType() == TransactionType.DEPOSIT) {
            BigDecimal newPaidDeposit = currentPaidDeposit.add(request.getAmount());
            if (newPaidDeposit.compareTo(booking.getTotalDepositPrice()) >= 0) {
                BookingStatus oldStatus = booking.getStatus();
                if (oldStatus == BookingStatus.PENDING || oldStatus == BookingStatus.CONFIRMED) {
                    booking.setStatus(BookingStatus.DEPOSITED);
                    booking.setHoldExpiresAt(null); // Vô hiệu hóa hạn giữ chỗ tạm thời (BOK-007)
                    bookingRepository.save(booking);

                    BookingStatusHistory history = BookingStatusHistory.builder()
                            .booking(booking)
                            .fromStatus(oldStatus)
                            .toStatus(BookingStatus.DEPOSITED)
                            .action("PAYMENT_COLLECTED")
                            .changedBy(currentUsername)
                            .note("Thu đủ tiền cọc " + request.getAmount() + " đ (Mã GD: " + paymentCode + ")")
                            .build();
                    bookingStatusHistoryRepository.save(history);

                    // Kích hoạt gửi email nhận cọc tự động bất đồng bộ (SET-003 & BR-08)
                    try {
                        emailNotificationService.sendDepositReceived(booking);
                    } catch (Exception e) {
                        log.error("Không thể gửi email xác nhận cọc cho đơn {}: {}", booking.getBookingCode(), e.getMessage());
                    }
                }
            } else {
                // Cọc một phần: Ghi nhận lịch sử
                BookingStatusHistory history = BookingStatusHistory.builder()
                        .booking(booking)
                        .fromStatus(booking.getStatus())
                        .toStatus(booking.getStatus())
                        .action("PARTIAL_PAYMENT")
                        .changedBy(currentUsername)
                        .note("Thu cọc 1 phần " + request.getAmount() + " đ. Còn thiếu: " + booking.getTotalDepositPrice().subtract(newPaidDeposit) + " đ")
                        .build();
                bookingStatusHistoryRepository.save(history);
            }
        } else if (request.getTransactionType() == TransactionType.RENTAL_FEE) {
            BookingStatusHistory history = BookingStatusHistory.builder()
                    .booking(booking)
                    .fromStatus(booking.getStatus())
                    .toStatus(booking.getStatus())
                    .action("PAYMENT_COLLECTED")
                    .changedBy(currentUsername)
                    .note("Thu tiền thuê " + request.getAmount() + " đ (Mã GD: " + paymentCode + ")")
                    .build();
            bookingStatusHistoryRepository.save(history);
        }

        return paymentMapper.toResponse(savedPayment);
    }

    @Override
    @Transactional(readOnly = true)
    public BookingPaymentSummaryResponse getBookingPaymentSummary(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + bookingId));

        List<Payment> payments = paymentRepository.findByBookingIdOrderByCreatedAtDesc(bookingId);

        BigDecimal paidRental = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                bookingId, TransactionType.RENTAL_FEE, PaymentStatus.SUCCESS
        );
        BigDecimal remainingRental = booking.getTotalRentalPrice().subtract(paidRental).max(BigDecimal.ZERO);
        boolean isRentalPaidInFull = remainingRental.compareTo(BigDecimal.ZERO) <= 0;

        BigDecimal paidDeposit = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                bookingId, TransactionType.DEPOSIT, PaymentStatus.SUCCESS
        );
        BigDecimal remainingDeposit = booking.getTotalDepositPrice().subtract(paidDeposit).max(BigDecimal.ZERO);
        boolean isDepositPaidInFull = remainingDeposit.compareTo(BigDecimal.ZERO) <= 0;

        BigDecimal totalPaid = paidRental.add(paidDeposit);

        return BookingPaymentSummaryResponse.builder()
                .bookingId(booking.getId())
                .bookingCode(booking.getBookingCode())
                .bookingStatus(booking.getStatus())
                .totalRentalPrice(booking.getTotalRentalPrice())
                .paidRentalPrice(paidRental)
                .remainingRentalPrice(remainingRental)
                .isRentalPaidInFull(isRentalPaidInFull)
                .totalDepositPrice(booking.getTotalDepositPrice())
                .paidDepositPrice(paidDeposit)
                .remainingDepositPrice(remainingDeposit)
                .isDepositPaidInFull(isDepositPaidInFull)
                .totalPaidAmount(totalPaid)
                .payments(paymentMapper.toResponseList(payments))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public DepositBalanceResponse getDepositBalance(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + bookingId));

        BigDecimal totalDepositCollected = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                bookingId, TransactionType.DEPOSIT, PaymentStatus.SUCCESS
        );
        BigDecimal totalPreviousRefunded = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                bookingId, TransactionType.REFUND, PaymentStatus.SUCCESS
        );
        BigDecimal netAvailableRefund = totalDepositCollected.subtract(totalPreviousRefunded).max(BigDecimal.ZERO);

        BigDecimal totalDamages = bookingDamageRepository.sumFeeByBookingIdAndStatus(bookingId, DamageStatus.ACTIVE);
        if (totalDamages == null) {
            totalDamages = BigDecimal.ZERO;
        }
        BigDecimal suggestedRefundAmount = netAvailableRefund.subtract(totalDamages).max(BigDecimal.ZERO);

        return DepositBalanceResponse.builder()
                .bookingId(booking.getId())
                .bookingCode(booking.getBookingCode())
                .bookingStatus(booking.getStatus())
                .totalDepositCollected(totalDepositCollected)
                .totalPreviousRefunded(totalPreviousRefunded)
                .netAvailableRefund(netAvailableRefund)
                .totalDamages(totalDamages)
                .suggestedRefundAmount(suggestedRefundAmount)
                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
                .customerEmail(booking.getCustomerEmail())
                .build();
    }

    @Override
    @Transactional
    public RefundPaymentResponse refundDeposit(RefundPaymentRequest request, String currentUsername) {
        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + request.getBookingId()));

        // BR-01: Bắt buộc đơn phải ở trạng thái RETURNED
        if (booking.getStatus() != BookingStatus.RETURNED) {
            throw new BadRequestException("Chỉ có thể hoàn cọc cho đơn hàng đã tiếp nhận đồ trả về (RETURNED)");
        }

        // BR-02: Kiểm tra số dư cọc khả dụng
        BigDecimal totalDepositCollected = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                booking.getId(), TransactionType.DEPOSIT, PaymentStatus.SUCCESS
        );
        BigDecimal totalPreviousRefunded = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                booking.getId(), TransactionType.REFUND, PaymentStatus.SUCCESS
        );
        BigDecimal netAvailableRefund = totalDepositCollected.subtract(totalPreviousRefunded).max(BigDecimal.ZERO);

        if (netAvailableRefund.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Đơn hàng không có số dư cọc khả dụng để hoàn trả");
        }

        if (request.getRefundAmount().compareTo(netAvailableRefund) > 0) {
            throw new BadRequestException("Số tiền hoàn không được vượt quá số dư cọc khả dụng (Tối đa: " + netAvailableRefund + " đ)");
        }

        // BR-05: Kiểm tra thông tin ngân hàng nếu phương thức là BANK_TRANSFER
        if (request.getPaymentMethod() == PaymentMethod.BANK_TRANSFER) {
            if (request.getBankName() == null || request.getBankName().trim().isEmpty() ||
                    request.getBankAccountNumber() == null || request.getBankAccountNumber().trim().isEmpty() ||
                    request.getBankAccountHolder() == null || request.getBankAccountHolder().trim().isEmpty()) {
                throw new BadRequestException("Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng nhận tiền (Ngân hàng, Số tài khoản, Chủ tài khoản)");
            }
        }

        // Xây dựng ghi chú giao dịch chi tiết
        StringBuilder noteBuilder = new StringBuilder();
        if (request.getPaymentMethod() == PaymentMethod.BANK_TRANSFER) {
            noteBuilder.append(String.format("STK: %s - Ngân hàng: %s - Chủ TK: %s. ",
                    request.getBankAccountNumber().trim(),
                    request.getBankName().trim(),
                    request.getBankAccountHolder().trim()));
        }
        if (request.getDeductionAmount() != null && request.getDeductionAmount().compareTo(BigDecimal.ZERO) > 0) {
            noteBuilder.append(String.format("Khấu trừ: %s đ (Lý do: %s). ",
                    request.getDeductionAmount(),
                    request.getDeductionReason() != null ? request.getDeductionReason().trim() : "Hư hại/Trễ hạn"));
        }
        if (request.getNote() != null && !request.getNote().trim().isEmpty()) {
            noteBuilder.append("Ghi chú: ").append(request.getNote().trim());
        }
        String finalNote = noteBuilder.toString().trim();

        String paymentCode = generatePaymentCode();

        Payment payment = Payment.builder()
                .paymentCode(paymentCode)
                .booking(booking)
                .transactionType(TransactionType.REFUND)
                .paymentMethod(request.getPaymentMethod())
                .amount(request.getRefundAmount())
                .status(PaymentStatus.SUCCESS)
                .bankTransactionId(request.getBankTransactionId())
                .note(finalNote.isEmpty() ? null : finalNote)
                .createdBy(currentUsername)
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        // BR-06: Chuyển trạng thái đơn sang COMPLETED
        booking.setStatus(BookingStatus.COMPLETED);
        bookingRepository.save(booking);

        BookingStatusHistory history = BookingStatusHistory.builder()
                .booking(booking)
                .fromStatus(BookingStatus.RETURNED)
                .toStatus(BookingStatus.COMPLETED)
                .action("DEPOSIT_REFUNDED")
                .changedBy(currentUsername)
                .note("Hoàn trả tiền cọc " + request.getRefundAmount() + " đ (Mã GD: " + paymentCode + "). Hoàn tất đơn hàng.")
                .build();
        bookingStatusHistoryRepository.save(history);

        // BR-07: Gửi email biên lai hoàn tiền cọc bất đồng bộ
        try {
            String bankInfo = null;
            if (request.getPaymentMethod() == PaymentMethod.BANK_TRANSFER) {
                bankInfo = String.format("%s - %s (%s)",
                        request.getBankName(),
                        request.getBankAccountNumber(),
                        request.getBankAccountHolder());
            }
            emailNotificationService.sendDepositRefunded(
                    booking,
                    request.getRefundAmount(),
                    request.getDeductionAmount(),
                    request.getDeductionReason(),
                    request.getPaymentMethod().name(),
                    bankInfo
            );
        } catch (Exception e) {
            log.error("Không thể gửi email hoàn cọc cho đơn {}: {}", booking.getBookingCode(), e.getMessage());
        }

        return paymentMapper.toRefundResponse(savedPayment);
    }

    @Override
    @Transactional
    public PaymentResponse voidPayment(Long paymentId, VoidPaymentRequest request, String currentUsername) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu thanh toán với ID: " + paymentId));

        if (payment.getStatus() == PaymentStatus.VOID) {
            throw new BadRequestException("Phiếu thanh toán này đã bị hủy trước đó");
        }

        Booking booking = payment.getBooking();

        // Xử lý Hủy phiếu hoàn cọc (REFUND) - BR-08
        if (payment.getTransactionType() == TransactionType.REFUND) {
            payment.setStatus(PaymentStatus.VOID);
            payment.setVoidedBy(currentUsername);
            payment.setVoidReason(request.getReason());
            payment.setVoidedAt(LocalDateTime.now());
            Payment savedPayment = paymentRepository.save(payment);

            // Khi Void phiếu refund, nếu đơn đang COMPLETED sẽ tự động lùi về RETURNED
            if (booking.getStatus() == BookingStatus.COMPLETED) {
                booking.setStatus(BookingStatus.RETURNED);
                bookingRepository.save(booking);

                BookingStatusHistory history = BookingStatusHistory.builder()
                        .booking(booking)
                        .fromStatus(BookingStatus.COMPLETED)
                        .toStatus(BookingStatus.RETURNED)
                        .action("REFUND_VOIDED")
                        .changedBy(currentUsername)
                        .note("Hủy phiếu hoàn cọc " + payment.getPaymentCode() + " do: " + request.getReason() + ". Lùi trạng thái về RETURNED")
                        .build();
                bookingStatusHistoryRepository.save(history);
            }

            return paymentMapper.toResponse(savedPayment);
        }

        // Chặn Void phiếu thu cọc/tiền thuê nếu đồ đã bàn giao hoặc hoàn tất (BR-06 PAY-001)
        if (booking.getStatus() == BookingStatus.DELIVERED ||
                booking.getStatus() == BookingStatus.RETURNED ||
                booking.getStatus() == BookingStatus.COMPLETED) {
            throw new BadRequestException("Không thể hủy phiếu thu của đơn hàng đã bàn giao đồ, trả đồ hoặc hoàn tất");
        }

        payment.setStatus(PaymentStatus.VOID);
        payment.setVoidedBy(currentUsername);
        payment.setVoidReason(request.getReason());
        payment.setVoidedAt(LocalDateTime.now());
        Payment savedPayment = paymentRepository.save(payment);

        // Nếu hủy phiếu cọc và dẫn đến thiếu cọc -> Lùi đơn từ DEPOSITED về CONFIRMED (BR-07 PAY-001)
        if (payment.getTransactionType() == TransactionType.DEPOSIT) {
            BigDecimal validRemainingDeposit = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(
                    booking.getId(), TransactionType.DEPOSIT, PaymentStatus.SUCCESS
            );
            if (booking.getStatus() == BookingStatus.DEPOSITED && validRemainingDeposit.compareTo(booking.getTotalDepositPrice()) < 0) {
                booking.setStatus(BookingStatus.CONFIRMED);
                bookingRepository.save(booking);

                BookingStatusHistory history = BookingStatusHistory.builder()
                        .booking(booking)
                        .fromStatus(BookingStatus.DEPOSITED)
                        .toStatus(BookingStatus.CONFIRMED)
                        .action("PAYMENT_VOIDED")
                        .changedBy(currentUsername)
                        .note("Hủy phiếu cọc " + payment.getPaymentCode() + " do: " + request.getReason() + ". Lùi trạng thái về CONFIRMED")
                        .build();
                bookingStatusHistoryRepository.save(history);
            }
        }

        return paymentMapper.toResponse(savedPayment);
    }

    private synchronized String generatePaymentCode() {
        String dateStr = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);
        long count = paymentRepository.countByCreatedAtBetween(startOfDay, endOfDay) + 1;
        String paymentCode = String.format("PAY-%s-%04d", dateStr, count);
        while (paymentRepository.findByPaymentCode(paymentCode).isPresent()) {
            count++;
            paymentCode = String.format("PAY-%s-%04d", dateStr, count);
        }
        return paymentCode;
    }
}
