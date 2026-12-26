package com.chickiestudio.payment.service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/** Ký và kiểm tra chữ ký HMAC-SHA512 theo tài liệu VNPay 2.1.0 (PAY-005 BR-01). */
final class VnpaySigner {

    static final String HASH_PARAM = "vnp_SecureHash";
    private static final String HASH_TYPE_PARAM = "vnp_SecureHashType";
    private static final String PARAM_PREFIX = "vnp_";
    private static final String ALGORITHM = "HmacSHA512";

    private VnpaySigner() {
        // Utility class
    }

    /** Chuỗi tham số sắp theo bảng chữ cái, đã mã hóa URL; dùng cho cả ký lẫn tạo đường dẫn. */
    static String toQuery(Map<String, String> params) {
        return new TreeMap<>(params).entrySet().stream()
                .filter(entry -> entry.getKey().startsWith(PARAM_PREFIX))
                .filter(entry -> !HASH_PARAM.equals(entry.getKey()) && !HASH_TYPE_PARAM.equals(entry.getKey()))
                .filter(entry -> entry.getValue() != null && !entry.getValue().isEmpty())
                .map(entry -> encode(entry.getKey()) + "=" + encode(entry.getValue()))
                .collect(Collectors.joining("&"));
    }

    static String sign(String query, String secret) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            return HexFormat.of().formatHex(mac.doFinal(query.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Không thể ký dữ liệu thanh toán", e);
        }
    }

    static boolean isValid(Map<String, String> params, String secret) {
        String received = params.get(HASH_PARAM);
        if (received == null || secret == null || secret.isBlank()) {
            return false;
        }
        byte[] expected = sign(toQuery(params), secret).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, received.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8));
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.US_ASCII);
    }
}
