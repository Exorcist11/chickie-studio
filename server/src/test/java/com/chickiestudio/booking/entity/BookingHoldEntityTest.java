package com.chickiestudio.booking.entity;

import com.chickiestudio.booking.dto.BookingResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class BookingHoldEntityTest {

    @Test
    @DisplayName("Booking entity khởi tạo mặc định có extensionCount = 0")
    void booking_DefaultExtensionCount() {
        Booking booking = Booking.builder()
                .bookingCode("BK-TEST-001")
                .customerName("Khách Hàng Test")
                .customerPhone("0981234567")
                .rentalStartDate(LocalDate.now())
                .rentalEndDate(LocalDate.now().plusDays(2))
                .build();

        assertThat(booking.getExtensionCount()).isEqualTo(0);
        assertThat(booking.getHoldExpiresAt()).isNull();
        assertThat(booking.getStatus()).isEqualTo(BookingStatus.PENDING);
    }

    @Test
    @DisplayName("Booking entity gán và lấy giá trị holdExpiresAt và extensionCount chính xác")
    void booking_SetAndGetHoldFields() {
        LocalDateTime holdExpiry = LocalDateTime.now().plusHours(2);
        Booking booking = Booking.builder()
                .bookingCode("BK-TEST-002")
                .customerName("Lê Thu Thảo")
                .customerPhone("0981234567")
                .rentalStartDate(LocalDate.now())
                .rentalEndDate(LocalDate.now().plusDays(1))
                .holdExpiresAt(holdExpiry)
                .extensionCount(2)
                .build();

        assertThat(booking.getHoldExpiresAt()).isEqualTo(holdExpiry);
        assertThat(booking.getExtensionCount()).isEqualTo(2);

        // Test setters
        LocalDateTime newExpiry = holdExpiry.plusHours(1);
        booking.setHoldExpiresAt(newExpiry);
        booking.setExtensionCount(3);

        assertThat(booking.getHoldExpiresAt()).isEqualTo(newExpiry);
        assertThat(booking.getExtensionCount()).isEqualTo(3);
    }

    @Test
    @DisplayName("BookingResponse DTO chứa trường holdExpiresAt và extensionCount")
    void bookingResponse_HoldFields() {
        LocalDateTime holdExpiry = LocalDateTime.now().plusHours(2);
        BookingResponse response = BookingResponse.builder()
                .id(100L)
                .bookingCode("BK-TEST-003")
                .customerName("Test DTO")
                .customerPhone("0981234567")
                .holdExpiresAt(holdExpiry)
                .extensionCount(1)
                .status(BookingStatus.PENDING)
                .totalRentalPrice(BigDecimal.valueOf(500000))
                .totalDepositPrice(BigDecimal.valueOf(1000000))
                .build();

        assertThat(response.getHoldExpiresAt()).isEqualTo(holdExpiry);
        assertThat(response.getExtensionCount()).isEqualTo(1);
    }
}
