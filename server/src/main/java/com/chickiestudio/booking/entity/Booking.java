package com.chickiestudio.booking.entity;

import com.chickiestudio.common.entity.BaseEntity;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "bookings")
public class Booking extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_code", nullable = false, unique = true, length = 50)
    private String bookingCode;

    @Column(name = "customer_name", nullable = false, length = 100)
    private String customerName;

    @Column(name = "customer_phone", nullable = false, length = 20)
    private String customerPhone;

    @Column(name = "customer_email", length = 255)
    private String customerEmail;

    @Column(name = "delivery_method", nullable = false, length = 30)
    @Builder.Default
    private String deliveryMethod = "PICKUP_STORE";

    @Column(name = "delivery_address")
    private String deliveryAddress;

    @Column(name = "rental_start_date", nullable = false)
    private LocalDate rentalStartDate;

    @Column(name = "rental_end_date", nullable = false)
    private LocalDate rentalEndDate;

    @Column(name = "hold_expires_at")
    private LocalDateTime holdExpiresAt;

    @Column(name = "extension_count", nullable = false)
    @Builder.Default
    private Integer extensionCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private BookingStatus status = BookingStatus.PENDING;

    @Column(name = "total_rental_price", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalRentalPrice = BigDecimal.ZERO;

    @Column(name = "total_deposit_price", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalDepositPrice = BigDecimal.ZERO;

    @Column(length = 500)
    private String note;

    /** Hồ sơ khách hàng (CUS-001); chỉ lưu ID để hai module không phụ thuộc vòng. */
    @Column(name = "customer_id")
    private Long customerId;

    /** Tên combo tại thời điểm đặt (CAT-004). */
    @Column(name = "combo_name", length = 150)
    private String comboName;

    @Column(name = "is_group_order", nullable = false)
    @Builder.Default
    private Boolean isGroupOrder = false;

    @Column(name = "group_name", length = 100)
    private String groupName;

    @Column(name = "coupon_code", length = 50)
    private String couponCode;

    /** Tổng tiền giảm; totalRentalPrice là số tiền thuê còn phải trả sau khi giảm. */
    @Column(name = "discount_amount", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "is_student_discount", nullable = false)
    @Builder.Default
    private Boolean isStudentDiscount = false;

    @Column(name = "student_card_image_url", length = 255)
    private String studentCardImageUrl;

    @OneToMany(mappedBy = "booking", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<BookingItem> items = new ArrayList<>();
}
