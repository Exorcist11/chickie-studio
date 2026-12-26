package com.chickiestudio.booking.dto;

import com.chickiestudio.booking.entity.BookingStatus;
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
public class BookingResponse {
    private Long id;
    private String bookingCode;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String deliveryMethod;
    private String deliveryAddress;
    private LocalDate rentalStartDate;
    private LocalDate rentalEndDate;
    private Integer durationDays;
    private LocalDateTime holdExpiresAt;
    private Integer extensionCount;
    private BookingStatus status;
    private BigDecimal totalRentalPrice;
    private BigDecimal totalDepositPrice;
    private BigDecimal totalAmount;
    private String note;
    private LocalDateTime createdAt;

    private BigDecimal discountAmount;
    private String couponCode;
    private Boolean isStudentDiscount;
    private String comboName;
    private Boolean isGroupOrder;
    private String groupName;

    // Các trường chỉ trả về cho CRM, luôn null trên API công khai (CUS-002, CUS-004)
    private Long customerId;
    private String studentCardImageUrl;
    private Boolean isBlacklisted;
    private String blacklistReason;

    @Builder.Default
    private List<BookingItemResponse> items = new ArrayList<>();

    @Builder.Default
    private List<BookingStatusHistoryResponse> statusHistories = new ArrayList<>();

    @Builder.Default
    private List<BookingStatus> nextValidStatuses = new ArrayList<>();
}
