package com.chickiestudio.notification.task;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.booking.service.BookingService;
import com.chickiestudio.notification.service.EmailNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

/** Việc chạy hằng ngày: đánh dấu đơn quá hạn và gửi email nhắc lịch nhận / trả đồ (SET-003). */
@Slf4j
@Component
@RequiredArgsConstructor
public class DailyBookingTask {

    private static final String VIETNAM_ZONE = "Asia/Ho_Chi_Minh";
    private static final Set<BookingStatus> PICKUP_STATUSES = Set.of(BookingStatus.CONFIRMED, BookingStatus.DEPOSITED);

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final EmailNotificationService emailNotificationService;

    @Scheduled(cron = "${chickie.booking.overdue-cron:0 5 0 * * *}", zone = VIETNAM_ZONE)
    public void markOverdueBookings() {
        int marked = bookingService.markOverdueBookings(LocalDate.now());
        log.info("Đã đánh dấu {} đơn quá hạn trả đồ", marked);
    }

    @Scheduled(cron = "${chickie.notification.reminder-cron:0 0 8 * * *}", zone = VIETNAM_ZONE)
    public void sendReminders() {
        LocalDate today = LocalDate.now();
        List<Booking> pickups = bookingRepository.findByStatusInAndRentalStartDateOrderByIdAsc(PICKUP_STATUSES, today.plusDays(1));
        pickups.forEach(emailNotificationService::sendPickupReminder);
        List<Booking> returns = bookingRepository.findByStatusInAndRentalEndDateOrderByIdAsc(Set.of(BookingStatus.DELIVERED), today);
        returns.forEach(emailNotificationService::sendReturnReminder);
        log.info("Đã xếp hàng {} email nhắc nhận đồ và {} email nhắc trả đồ", pickups.size(), returns.size());
    }
}
