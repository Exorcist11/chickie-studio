package com.chickiestudio.setting.service;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** Danh mục khóa cấu hình kèm giá trị mặc định an toàn (SET-001 BR-04). */
@Getter
@RequiredArgsConstructor
public enum SettingKey {
    SHOP_NAME("shop.name", "Chickie Studio", "STRING", "Tên thương hiệu tiệm"),
    SHOP_HOTLINE("shop.hotline", "0901234567", "STRING", "Hotline hỗ trợ khách hàng"),
    SHOP_COMPLAINT_HOTLINE("shop.complaint_hotline", "", "STRING", "Hotline phản ánh khiếu nại"),
    SHOP_ZALO("shop.zalo", "0901234567", "STRING", "Số Zalo tư vấn"),
    SHOP_FACEBOOK("shop.facebook_url", "", "STRING", "Link Facebook Page"),
    SHOP_ADDRESS("shop.address", "123 Đường Láng, Đống Đa, Hà Nội", "STRING", "Địa chỉ showroom"),
    SHOP_OPEN_HOURS("shop.open_hours", "08:30 - 21:30 hàng ngày", "STRING", "Giờ mở cửa"),
    CLOTHING_BUFFER_DAYS("rental.clothing_buffer_days", "1", "INTEGER", "Số ngày đệm giặt ủi trang phục"),
    CAMERA_BUFFER_DAYS("rental.camera_buffer_days", "0", "INTEGER", "Số ngày đệm kiểm tra máy ảnh"),
    MAX_RENTAL_DAYS("rental.max_days", "7", "INTEGER", "Số ngày thuê tối đa cho 1 lượt"),
    DEPOSIT_RATE_PERCENT("payment.deposit_rate_percent", "50", "INTEGER", "Tỷ lệ cọc khi sản phẩm chưa khai báo tiền cọc (%)"),
    HOLD_DURATION_MINUTES("booking.hold_duration_minutes", "120", "INTEGER", "Thời gian giữ chỗ tạm thời (phút)"),
    BANK_BIN("payment.vietqr.bank_bin", "", "STRING", "Mã BIN ngân hàng nhận tiền"),
    BANK_CODE("payment.vietqr.bank_code", "", "STRING", "Mã viết tắt ngân hàng"),
    BANK_NAME("payment.vietqr.bank_name", "", "STRING", "Tên ngân hàng"),
    BANK_ACCOUNT_NUMBER("payment.vietqr.account_number", "", "STRING", "Số tài khoản nhận tiền"),
    BANK_ACCOUNT_NAME("payment.vietqr.account_name", "", "STRING", "Tên chủ tài khoản"),
    MAIL_SENDER_NAME("notification.mail_sender_name", "", "STRING", "Tên hiển thị người gửi email"),
    MAIL_SENDER_EMAIL("notification.mail_sender_email", "", "STRING", "Địa chỉ email gửi đi"),
    ANNOUNCEMENT_TEXT("home.announcement_text", "", "STRING", "Dòng thông báo nổi bật đầu trang"),
    ANNOUNCEMENT_LINK("home.announcement_link", "", "STRING", "Link của dòng thông báo");

    private final String key;
    private final String defaultValue;
    private final String dataType;
    private final String description;
}
