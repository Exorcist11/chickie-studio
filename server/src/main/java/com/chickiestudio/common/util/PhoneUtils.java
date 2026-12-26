package com.chickiestudio.common.util;

public final class PhoneUtils {

    public static final String PHONE_REGEX = "^(0|\\+84)[0-9]{9,10}$";
    public static final String PHONE_MESSAGE = "Số điện thoại không hợp lệ (phải bắt đầu bằng 0 hoặc +84 và gồm 10 chữ số)";

    private static final String COUNTRY_CODE = "84";

    private PhoneUtils() {
        // Utility class
    }

    /** Chuẩn hóa về dạng nội địa 0xxxxxxxxx để định danh khách hàng (CUS-001 BR-01). */
    public static String normalize(String phone) {
        if (phone == null) {
            return "";
        }
        String digits = phone.replaceAll("[^0-9]", "");
        return digits.startsWith(COUNTRY_CODE) ? "0" + digits.substring(COUNTRY_CODE.length()) : digits;
    }

    public static boolean matches(String first, String second) {
        String normalized = normalize(first);
        return !normalized.isEmpty() && normalized.equals(normalize(second));
    }
}
