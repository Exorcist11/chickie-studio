package com.chickiestudio.payment.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.entity.BookingStatusHistory;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.booking.repository.BookingStatusHistoryRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.payment.dto.CollectPaymentRequest;
import com.chickiestudio.payment.dto.CreateVnpayUrlRequest;
import com.chickiestudio.payment.dto.PayableAmount;
import com.chickiestudio.payment.dto.VnpayIpnResponse;
import com.chickiestudio.payment.dto.VnpayUrlResponse;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Thanh toán qua cổng VNPay và ghi nhận tự động qua IPN (PAY-005). */
@Slf4j
@Service
@RequiredArgsConstructor
public class VnpayService {

    private static final String IPN_ACTOR = "VNPAY_IPN";
    private static final String SUCCESS_CODE = "00";
    private static final int SESSION_MINUTES = 15;
    private static final BigDecimal AMOUNT_MULTIPLIER = BigDecimal.valueOf(100);
    private static final ZoneId VIETNAM_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNPAY_TIME = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    /** Mã giao dịch: [mã đơn]_[D: cọc | R: tiền thuê][số tiền]_[thời điểm tạo]. */
    private static final Pattern TXN_REF = Pattern.compile("^([A-Za-z0-9-]+)_([DR])(\\d+)_\\d+$");

    private static final VnpayIpnResponse CONFIRMED = new VnpayIpnResponse("00", "Confirm Success");
    private static final VnpayIpnResponse NOT_FOUND = new VnpayIpnResponse("01", "Order not found");
    private static final VnpayIpnResponse ALREADY_CONFIRMED = new VnpayIpnResponse("02", "Order already confirmed");
    private static final VnpayIpnResponse INVALID_AMOUNT = new VnpayIpnResponse("04", "Invalid amount");
    private static final VnpayIpnResponse INVALID_CHECKSUM = new VnpayIpnResponse("97", "Invalid Checksum");

    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;
    private final OutstandingBalanceService balanceService;

    @Value("${chickie.payment.vnpay.tmn-code:}")
    private String tmnCode;

    @Value("${chickie.payment.vnpay.hash-secret:}")
    private String hashSecret;

    @Value("${chickie.payment.vnpay.pay-url:https://sandbox.vnpayment.vn/paymentv2/vpcpay.html}")
    private String payUrl;

    @Value("${chickie.server.public-url:http://localhost:8080}")
    private String serverPublicUrl;

    @Value("${chickie.client.base-url:http://localhost:3000}")
    private String clientBaseUrl;

    @Transactional(readOnly = true)
    public VnpayUrlResponse createPaymentUrl(CreateVnpayUrlRequest request, String clientIp) {
        if (tmnCode.isBlank() || hashSecret.isBlank()) {
            throw new BadRequestException("Cổng VNPay chưa được kích hoạt. Vui lòng chuyển khoản hoặc liên hệ cửa hàng");
        }
        Booking booking = bookingRepository.findByBookingCode(request.bookingCode())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với mã: " + request.bookingCode()));
        PayableAmount payable = balanceService.getPayable(booking, request.paymentType());
        long amount = payable.amount().setScale(0, RoundingMode.CEILING).longValueExact();
        LocalDateTime now = LocalDateTime.now(VIETNAM_ZONE);
        long sessionMinutes = resolveSessionMinutes(booking);
        boolean isDeposit = payable.type() == TransactionType.DEPOSIT;

        Map<String, String> params = new HashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode);
        params.put("vnp_Amount", String.valueOf(amount * AMOUNT_MULTIPLIER.longValue()));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", booking.getBookingCode() + "_" + (isDeposit ? "D" : "R") + amount + "_" + now.format(VNPAY_TIME));
        params.put("vnp_OrderInfo", (isDeposit ? "Thanh toan coc don " : "Thanh toan tien thue don ") + booking.getBookingCode());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", serverPublicUrl + "/api/public/payments/vnpay/return");
        params.put("vnp_IpAddr", clientIp);
        params.put("vnp_CreateDate", now.format(VNPAY_TIME));
        params.put("vnp_ExpireDate", now.plusMinutes(sessionMinutes).format(VNPAY_TIME));
        params.put("vnp_BankCode", request.bankCode());
        String query = VnpaySigner.toQuery(params);
        return new VnpayUrlResponse(payUrl + "?" + query + "&" + VnpaySigner.HASH_PARAM + "=" + VnpaySigner.sign(query, hashSecret));
    }

    /** Xử lý thông báo từ VNPay; gọi lại nhiều lần vẫn chỉ ghi nhận một khoản thu (BR-02). */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public VnpayIpnResponse handleIpn(Map<String, String> params) {
        if (!VnpaySigner.isValid(params, hashSecret)) {
            log.warn("IPN VNPay sai chữ ký, mã tham chiếu: {}", params.get("vnp_TxnRef"));
            return INVALID_CHECKSUM;
        }
        Matcher reference = TXN_REF.matcher(params.getOrDefault("vnp_TxnRef", ""));
        if (!reference.matches()) {
            return NOT_FOUND;
        }
        Optional<Booking> lockedBooking = bookingRepository.findByBookingCodeForUpdate(reference.group(1));
        if (lockedBooking.isEmpty()) {
            return NOT_FOUND;
        }
        BigDecimal amount = new BigDecimal(reference.group(3));
        if (!amount.multiply(AMOUNT_MULTIPLIER).toPlainString().equals(params.get("vnp_Amount"))) {
            return INVALID_AMOUNT;
        }
        String transactionNo = params.get("vnp_TransactionNo");
        if (paymentRepository.existsByPaymentMethodAndBankTransactionId(PaymentMethod.VNPAY, transactionNo)) {
            return ALREADY_CONFIRMED;
        }
        if (isSuccessful(params)) {
            TransactionType type = "D".equals(reference.group(2)) ? TransactionType.DEPOSIT : TransactionType.RENTAL_FEE;
            recordPayment(lockedBooking.get(), type, amount, transactionNo);
        }
        return CONFIRMED;
    }

    /** Địa chỉ trang kết quả cho khách. Chỉ để hiển thị, việc ghi nhận tiền do IPN thực hiện. */
    public String buildReturnRedirect(Map<String, String> params) {
        Matcher reference = TXN_REF.matcher(params.getOrDefault("vnp_TxnRef", ""));
        if (!VnpaySigner.isValid(params, hashSecret) || !reference.matches()) {
            return clientBaseUrl + "/tra-cuu-don";
        }
        return UriComponentsBuilder.fromUriString(clientBaseUrl)
                .pathSegment("booking", "success", reference.group(1))
                .queryParam("payment", isSuccessful(params) ? "success" : "failed")
                .toUriString();
    }

    private void recordPayment(Booking booking, TransactionType type, BigDecimal amount, String transactionNo) {
        boolean isClosed = booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.COMPLETED;
        if (isClosed || amount.compareTo(balanceService.getRemaining(booking, type)) > 0) {
            // Khách đã bị trừ tiền nhưng đơn không còn nhận được khoản này: để lại dấu vết cho nhân viên hoàn tiền
            log.warn("Khoản VNPay {} của đơn {} cần đối soát thủ công", transactionNo, booking.getBookingCode());
            historyRepository.save(BookingStatusHistory.builder()
                    .booking(booking)
                    .fromStatus(booking.getStatus())
                    .toStatus(booking.getStatus())
                    .action("PAYMENT_REVIEW")
                    .changedBy(IPN_ACTOR)
                    .note(String.format("[CẦN ĐỐI SOÁT] VNPay đã thu %s đ (mã GD %s) nhưng chưa ghi nhận được vào đơn", amount, transactionNo))
                    .build());
            return;
        }
        paymentService.collectPayment(CollectPaymentRequest.builder()
                .bookingId(booking.getId())
                .transactionType(type)
                .paymentMethod(PaymentMethod.VNPAY)
                .amount(amount)
                .bankTransactionId(transactionNo)
                .note("Thanh toán trực tuyến qua VNPay")
                .build(), IPN_ACTOR);
    }

    /** Không để phiên thanh toán kéo dài hơn hạn giữ chỗ, tránh khách trả tiền cho đơn đã hủy. */
    private static long resolveSessionMinutes(Booking booking) {
        LocalDateTime holdExpiresAt = booking.getHoldExpiresAt();
        if (booking.getStatus() != BookingStatus.PENDING || holdExpiresAt == null) {
            return SESSION_MINUTES;
        }
        long remainingMinutes = ChronoUnit.MINUTES.between(LocalDateTime.now(), holdExpiresAt);
        if (remainingMinutes < 1) {
            throw new BadRequestException("Đơn thuê đã hết hạn giữ chỗ, vui lòng đặt lại đơn mới");
        }
        return Math.min(SESSION_MINUTES, remainingMinutes);
    }

    private static boolean isSuccessful(Map<String, String> params) {
        return SUCCESS_CODE.equals(params.get("vnp_ResponseCode"))
                && SUCCESS_CODE.equals(params.getOrDefault("vnp_TransactionStatus", SUCCESS_CODE));
    }
}
