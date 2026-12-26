package com.chickiestudio.payment.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.common.util.PhoneUtils;
import com.chickiestudio.payment.dto.PayableAmount;
import com.chickiestudio.payment.dto.VietQrResponse;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.setting.dto.SystemSettingsDto;
import com.chickiestudio.setting.service.SystemSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/** Sinh mã VietQR theo chuẩn EMVCo / Napas 247 cho từng đơn thuê (PAY-004). */
@Service
@RequiredArgsConstructor
public class VietQrService {

    private static final String QR_IMAGE_URL = "https://img.vietqr.io/image/{bin}-{account}-compact2.png";
    private static final String NAPAS_AID = "A000000727";
    private static final String TRANSFER_TO_ACCOUNT = "QRIBFTTA";
    private static final String VND_CURRENCY_CODE = "704";
    private static final int PHONE_SUFFIX_LENGTH = 4;
    private static final int CRC_INITIAL = 0xFFFF;
    private static final int CRC_POLYNOMIAL = 0x1021;

    private final BookingRepository bookingRepository;
    private final OutstandingBalanceService balanceService;
    private final SystemSettingService systemSettingService;

    @Transactional(readOnly = true)
    public VietQrResponse getByBookingCode(String bookingCode, TransactionType type) {
        return createQr(bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với mã: " + bookingCode)), type);
    }

    @Transactional(readOnly = true)
    public VietQrResponse getByBookingId(Long bookingId, TransactionType type) {
        return createQr(bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + bookingId)), type);
    }

    public boolean isConfigured() {
        return systemSettingService.isBankTransferConfigured();
    }

    public VietQrResponse createQr(Booking booking, TransactionType requestedType) {
        if (!isConfigured()) {
            throw new ResourceNotFoundException("Cửa hàng chưa cấu hình tài khoản nhận chuyển khoản. Vui lòng liên hệ hotline");
        }
        SystemSettingsDto settings = systemSettingService.getSettings();
        PayableAmount payable = balanceService.getPayable(booking, requestedType);
        BigDecimal amount = payable.amount().setScale(0, RoundingMode.CEILING);
        String memo = buildMemo(booking);
        String imageUrl = UriComponentsBuilder.fromUriString(QR_IMAGE_URL)
                .queryParam("amount", "{amount}")
                .queryParam("addInfo", "{memo}")
                .queryParam("accountName", "{name}")
                .encode()
                .buildAndExpand(Map.of(
                        "bin", settings.bankBin(),
                        "account", settings.bankAccountNumber(),
                        "amount", amount.toPlainString(),
                        "memo", memo,
                        "name", settings.bankAccountName()))
                .toUriString();
        return VietQrResponse.builder()
                .bookingCode(booking.getBookingCode())
                .paymentType(payable.type())
                .bankCode(settings.bankCode())
                .bankName(settings.bankName())
                .bankBin(settings.bankBin())
                .accountNumber(settings.bankAccountNumber())
                .accountName(settings.bankAccountName())
                .amount(amount)
                .memo(memo)
                .qrImageUrl(imageUrl)
                .emvcoPayload(buildPayload(settings.bankBin(), settings.bankAccountNumber(), amount, memo))
                .build();
    }

    /** Nội dung chuyển khoản: CHICKIE [mã đơn không dấu gạch] [4 số cuối điện thoại]. */
    static String buildMemo(Booking booking) {
        String phone = PhoneUtils.normalize(booking.getCustomerPhone());
        String suffix = phone.substring(Math.max(0, phone.length() - PHONE_SUFFIX_LENGTH));
        return "CHICKIE " + booking.getBookingCode().replaceAll("[^A-Za-z0-9]", "") + " " + suffix;
    }

    static String buildPayload(String bankBin, String accountNumber, BigDecimal amount, String memo) {
        String beneficiary = field("00", bankBin) + field("01", accountNumber);
        String merchant = field("00", NAPAS_AID) + field("01", beneficiary) + field("02", TRANSFER_TO_ACCOUNT);
        String payload = field("00", "01")
                + field("01", "12")
                + field("38", merchant)
                + field("53", VND_CURRENCY_CODE)
                + field("54", amount.toPlainString())
                + field("58", "VN")
                + field("62", field("08", memo))
                + "6304";
        return payload + String.format("%04X", crc16(payload));
    }

    private static String field(String id, String value) {
        return id + String.format("%02d", value.length()) + value;
    }

    /** CRC-16/CCITT-FALSE theo đặc tả EMVCo. */
    static int crc16(String payload) {
        int crc = CRC_INITIAL;
        for (byte current : payload.getBytes(StandardCharsets.US_ASCII)) {
            crc ^= (current & 0xFF) << 8;
            for (int bit = 0; bit < 8; bit++) {
                crc = (crc & 0x8000) != 0 ? (crc << 1) ^ CRC_POLYNOMIAL : crc << 1;
            }
            crc &= CRC_INITIAL;
        }
        return crc;
    }
}
