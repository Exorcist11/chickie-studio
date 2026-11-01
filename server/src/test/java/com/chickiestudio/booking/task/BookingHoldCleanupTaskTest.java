package com.chickiestudio.booking.task;

import com.chickiestudio.booking.service.BookingService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingHoldCleanupTaskTest {

    @Mock
    private BookingService bookingService;

    @InjectMocks
    private BookingHoldCleanupTask cleanupTask;

    @Test
    @DisplayName("BOK-007: cleanupExpiredHolds gọi service giải phóng các đơn quá hạn thành công (có đơn quá hạn)")
    void cleanupExpiredHolds_Success() {
        when(bookingService.releaseExpiredHoldBookings(any(LocalDateTime.class))).thenReturn(3);

        cleanupTask.cleanupExpiredHolds();

        verify(bookingService).releaseExpiredHoldBookings(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("BOK-007: cleanupExpiredHolds khi không có đơn nào quá hạn (releasedCount = 0)")
    void cleanupExpiredHolds_ZeroReleased() {
        when(bookingService.releaseExpiredHoldBookings(any(LocalDateTime.class))).thenReturn(0);

        cleanupTask.cleanupExpiredHolds();

        verify(bookingService).releaseExpiredHoldBookings(any(LocalDateTime.class));
    }

    @Test
    @DisplayName("BOK-007: cleanupExpiredHolds bắt và ghi log ngoại lệ an toàn nếu service phát sinh lỗi")
    void cleanupExpiredHolds_HandlesException() {
        doThrow(new RuntimeException("Database connection timeout"))
                .when(bookingService).releaseExpiredHoldBookings(any(LocalDateTime.class));

        // Không ném ra ngoại lệ ra ngoài
        cleanupTask.cleanupExpiredHolds();

        verify(bookingService).releaseExpiredHoldBookings(any(LocalDateTime.class));
    }
}
