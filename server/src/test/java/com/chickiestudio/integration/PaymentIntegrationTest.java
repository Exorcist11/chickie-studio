package com.chickiestudio.integration;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** VietQR, VNPay và biên bản bàn giao. */
class PaymentIntegrationTest extends IntegrationTest {

    private static final LocalDate START = LocalDate.now().plusDays(10);

    @Autowired
    private PaymentRepository paymentRepository;

    private Booking newBooking() throws Exception {
        return createBooking(createProduct(CategoryType.COSTUME, 1, "M"), newPhone(), START, START.plusDays(1));
    }

    /** Ký độc lập với mã nguồn để phát hiện sai lệch thuật toán. */
    private String signedQuery(Map<String, String> params) throws Exception {
        String query = new TreeMap<>(params).entrySet().stream()
                .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII)).collect(Collectors.joining("&"));
        Mac mac = Mac.getInstance("HmacSHA512");
        mac.init(new SecretKeySpec("test-only-hash-key".getBytes(), "HmacSHA512"));
        // MockMvc không đổi "+" thành dấu cách như máy chủ thật nên gửi dạng %20; chữ ký vẫn tính trên "+"
        return query.replace("+", "%20") + "&vnp_SecureHash=" + HexFormat.of().formatHex(mac.doFinal(query.getBytes()));
    }

    private String ipn(String query) throws Exception {
        return send(get(java.net.URI.create("/api/public/payments/vnpay/ipn?" + query)), null).body().path("RspCode").asText();
    }

    private Map<String, String> paymentParams(Booking booking, String type) throws Exception {
        Response created = guest(HttpMethod.POST, "/api/public/payments/vnpay/create-url",
                Map.of("bookingCode", booking.getBookingCode(), "paymentType", type, "bankCode", ""));
        assertOk(created);
        Map<String, String> sent = UriComponentsBuilder.fromUriString(created.data().path("paymentUrl").asText()).build()
                .getQueryParams().toSingleValueMap();
        Map<String, String> params = new TreeMap<>();
        params.put("vnp_TxnRef", sent.get("vnp_TxnRef"));
        params.put("vnp_Amount", sent.get("vnp_Amount"));
        params.put("vnp_OrderInfo", URLDecoder.decode(sent.get("vnp_OrderInfo"), StandardCharsets.UTF_8));
        params.put("vnp_ResponseCode", "00");
        params.put("vnp_TransactionStatus", "00");
        params.put("vnp_TransactionNo", String.valueOf(next()));
        return params;
    }

    private Booking reload(Booking booking) {
        return bookingRepository.findById(booking.getId()).orElseThrow();
    }

    @Test
    void vnpayIpn_repeated_recordsPaymentOnce() throws Exception {
        Booking booking = newBooking();
        Map<String, String> params = paymentParams(booking, "DEPOSIT");
        assertThat(params.get("vnp_Amount")).isEqualTo("50000000");
        String query = signedQuery(params);
        assertThat(ipn(query.replace("vnp_Amount=50000000", "vnp_Amount=100"))).isEqualTo("97");
        assertThat(ipn(query)).isEqualTo("00");
        assertThat(ipn(query)).isEqualTo("02");
        assertThat(reload(booking).getStatus()).isEqualTo(BookingStatus.DEPOSITED);
        assertThat(paymentRepository.findByBookingIdOrderByCreatedAtDesc(booking.getId())).singleElement()
                .satisfies(payment -> {
                    assertThat(payment.getPaymentMethod()).isEqualTo(PaymentMethod.VNPAY);
                    assertThat(payment.getCreatedBy()).isEqualTo("VNPAY_IPN");
                });

        Map<String, String> rental = paymentParams(booking, "DEPOSIT");
        assertThat(rental.get("vnp_Amount")).isEqualTo("40000000");
        assertThat(ipn(signedQuery(rental))).isEqualTo("00");
        assertStatus(guest(HttpMethod.POST, "/api/public/payments/vnpay/create-url", Map.of("bookingCode", booking.getBookingCode())), 400);
    }

    @Test
    void vnpayIpn_invalidOrFailedTransactions_neverRecordPayment() throws Exception {
        Booking booking = newBooking();
        Map<String, String> params = paymentParams(booking, "RENTAL_FEE");
        params.put("vnp_Amount", "100");
        assertThat(ipn(signedQuery(params))).isEqualTo("04");
        params = paymentParams(booking, "DEPOSIT");
        params.put("vnp_ResponseCode", "24");
        assertThat(ipn(signedQuery(params))).isEqualTo("00");
        params.put("vnp_TxnRef", "BK-KHONGCO_D500000_1");
        assertThat(ipn(signedQuery(params))).isEqualTo("01");
        params.put("vnp_TxnRef", "sai-dinh-dang");
        assertThat(ipn(signedQuery(params))).isEqualTo("01");
        assertThat(paymentRepository.findByBookingIdOrderByCreatedAtDesc(booking.getId())).isEmpty();
        assertStatus(guest(HttpMethod.POST, "/api/public/payments/vnpay/create-url", Map.of("bookingCode", "KHONG-CO")), 404);
    }

    @Test
    void vnpayIpn_cancelledBooking_leavesNoteForStaff() throws Exception {
        Booking booking = newBooking();
        String query = signedQuery(paymentParams(booking, "DEPOSIT"));
        assertOk(changeStatus(booking, "CANCELLED"));
        assertThat(ipn(query)).isEqualTo("00");
        assertThat(paymentRepository.findByBookingIdOrderByCreatedAtDesc(booking.getId())).isEmpty();
        assertThat(staff(HttpMethod.GET, "/api/admin/bookings/" + booking.getId(), null).body().toString()).contains("CẦN ĐỐI SOÁT");
    }

    @Test
    void vnpayReturn_redirectsToResultPage() throws Exception {
        Booking booking = newBooking();
        Map<String, String> params = paymentParams(booking, "DEPOSIT");
        String location = mockMvc.perform(get(java.net.URI.create("/api/public/payments/vnpay/return?" + signedQuery(params))))
                .andReturn().getResponse().getHeader("Location");
        assertThat(location).endsWith("/booking/success/" + booking.getBookingCode() + "?payment=success");
        assertThat(mockMvc.perform(get("/api/public/payments/vnpay/return?vnp_TxnRef=gia-mao")).andReturn().getResponse()
                .getHeader("Location")).endsWith("/tra-cuu-don");
    }

    @Test
    void vietQr_usesServerAmountAndConfiguredAccount() throws Exception {
        Booking booking = newBooking();
        String url = "/api/public/bookings/" + booking.getBookingCode() + "/vietqr?amount=1";
        assertStatus(guest(HttpMethod.GET, url, null), 404);
        var original = admin(HttpMethod.GET, "/api/admin/system-settings", null).data();
        Map<String, Object> settings = objectMapper.convertValue(original, new com.fasterxml.jackson.core.type.TypeReference<>() { });
        settings.putAll(Map.of("bankBin", "970407", "bankCode", "TCB", "bankName", "Techcombank",
                "bankAccountNumber", "1900000000", "bankAccountName", "CHICKIE TEST"));
        assertOk(admin(HttpMethod.PUT, "/api/admin/system-settings", settings));
        try {
            Response deposit = guest(HttpMethod.GET, url, null);
            assertOk(deposit);
            assertThat(deposit.data().path("amount").asLong()).isEqualTo(500000);
            assertThat(deposit.data().path("memo").asText()).matches("CHICKIE BK[A-Z0-9]+ \\d{4}");
            assertThat(deposit.data().path("qrImageUrl").asText()).contains("970407-1900000000", "amount=500000");
            assertThat(guest(HttpMethod.GET, "/api/public/system-settings/general", null).data().path("bankTransferEnabled").asBoolean()).isTrue();
            assertOk(pay(booking, "DEPOSIT", "CASH", 500000));
            assertThat(staff(HttpMethod.GET, "/api/admin/bookings/" + booking.getId() + "/vietqr", null).data().path("paymentType").asText())
                    .isEqualTo("RENTAL_FEE");
            newBooking();
        } finally {
            assertOk(admin(HttpMethod.PUT, "/api/admin/system-settings", original));
        }
        assertStatus(staff(HttpMethod.PUT, "/api/admin/system-settings", original), 403);
    }

    @Test
    void handover_fullCycle_requiresSignatureAndPhone() throws Exception {
        Booking booking = newBooking();
        String base = "/api/admin/bookings/" + booking.getId();
        Map<String, Object> unsigned = Map.of("evidenceImages", List.of("/uploads/images/a.jpg"), "staffNote", "Đủ phụ kiện");
        assertStatus(staff(HttpMethod.POST, base + "/handover", unsigned), 400);
        assertOk(pay(booking, "DEPOSIT", "CASH", 500000));
        assertStatus(staff(HttpMethod.POST, base + "/handover", unsigned), 400);
        assertStatus(staff(HttpMethod.POST, base + "/handover", Map.of("evidenceImages", List.of("/a.jpg"), "signatureDataUrl", "abc")), 400);
        assertStatus(staff(HttpMethod.POST, base + "/handover",
                Map.of("evidenceImages", List.of("/a.jpg"), "signatureDataUrl", "data:image/png;base64,@@")), 400);
        assertStatus(staff(HttpMethod.POST, base + "/return-handover", unsigned), 400);

        Map<String, String> tracking = Map.of("bookingCode", booking.getBookingCode(), "phone", booking.getCustomerPhone());
        assertStatus(guest(HttpMethod.POST, "/api/public/bookings/handover-confirm", tracking), 404);
        Response delivered = staff(HttpMethod.POST, base + "/handover",
                Map.of("evidenceImages", List.of("/uploads/images/a.jpg"), "signatureDataUrl", PNG_DATA_URL));
        assertOk(delivered);
        assertThat(delivered.data().path("customerSignatureUrl").asText()).startsWith("/uploads/images/").endsWith(".png");
        assertThat(reload(booking).getStatus()).isEqualTo(BookingStatus.DELIVERED);
        assertOk(guest(HttpMethod.POST, "/api/public/bookings/handover-confirm", tracking));
        Response document = guest(HttpMethod.POST, "/api/public/bookings/handover-doc", tracking);
        assertThat(document.data()).hasSize(1);
        assertThat(document.data().get(0).has("createdBy")).isFalse();
        assertStatus(guest(HttpMethod.POST, "/api/public/bookings/handover-doc",
                Map.of("bookingCode", booking.getBookingCode(), "phone", "0999999999")), 404);
        assertOk(staff(HttpMethod.POST, base + "/return-handover", unsigned));
        assertThat(staff(HttpMethod.GET, base + "/handovers", null).data()).hasSize(2);
    }
}
