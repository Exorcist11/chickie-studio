package com.chickiestudio.booking.task;

import com.chickiestudio.booking.service.BookingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
public class BookingHoldCleanupTask {

    private final BookingService bookingService;

    @Scheduled(fixedDelayString = "${chickie.booking.hold-cleanup-interval-ms:180000}")
    public void cleanupExpiredHolds() {
        try {
            int releasedCount = bookingService.releaseExpiredHoldBookings(LocalDateTime.now());
            if (releasedCount > 0) {
                log.info("Background Scheduler: Đã giải phóng thành công {} đơn giữ chỗ quá hạn cọc", releasedCount);
            }
        } catch (Exception e) {
            log.error("Lỗi khi chạy tác vụ giải phóng đơn giữ chỗ quá hạn: {}", e.getMessage(), e);
        }
    }
}
