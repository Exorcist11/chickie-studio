package com.chickiestudio.report.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.report.dto.ActionQueueItemResponse;
import com.chickiestudio.report.dto.ActionQueueItemResponse.QueueItem;
import com.chickiestudio.report.dto.ActionQueueType;
import com.chickiestudio.report.dto.DashboardSummaryResponse;
import com.chickiestudio.report.repository.ReportRepository;
import com.chickiestudio.report.repository.ReportRepository.BookingPaid;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Số liệu và hàng đợi việc cần làm trong ngày (RPT-001). */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final int EXPIRING_HOLD_MINUTES = 30;
    private static final Set<BookingStatus> READY_TO_DELIVER = Set.of(BookingStatus.CONFIRMED, BookingStatus.DEPOSITED);
    private static final Set<BookingStatus> WITH_CUSTOMER = Set.of(BookingStatus.DELIVERED, BookingStatus.OVERDUE);

    private final BookingRepository bookingRepository;
    private final ReportRepository reportRepository;

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        return new DashboardSummaryResponse(
                LocalDate.now(),
                findBookings(ActionQueueType.DELIVER_TODAY).size(),
                findBookings(ActionQueueType.RETURN_TODAY).size(),
                findBookings(ActionQueueType.OVERDUE).size(),
                findBookings(ActionQueueType.EXPIRING_HOLD).size(),
                bookingRepository.countByStatusIn(WITH_CUSTOMER));
    }

    @Transactional(readOnly = true)
    public List<ActionQueueItemResponse> getActionQueue(ActionQueueType type) {
        List<Booking> bookings = findBookings(type);
        if (bookings.isEmpty()) {
            return List.of();
        }
        Map<Long, BigDecimal> paidRentals = reportRepository.sumRentalPaid(bookings.stream().map(Booking::getId).toList())
                .stream().collect(Collectors.toMap(BookingPaid::getBookingId, BookingPaid::getAmount));
        return bookings.stream()
                .map(booking -> toResponse(booking, paidRentals.getOrDefault(booking.getId(), BigDecimal.ZERO)))
                .toList();
    }

    private List<Booking> findBookings(ActionQueueType type) {
        LocalDate today = LocalDate.now();
        return switch (type) {
            case DELIVER_TODAY -> bookingRepository.findByStatusInAndRentalStartDateOrderByIdAsc(READY_TO_DELIVER, today);
            case RETURN_TODAY -> bookingRepository.findByStatusInAndRentalEndDateOrderByIdAsc(Set.of(BookingStatus.DELIVERED), today);
            case OVERDUE -> bookingRepository.findByStatusInAndRentalEndDateBeforeOrderByRentalEndDateAsc(WITH_CUSTOMER, today);
            case EXPIRING_HOLD -> {
                LocalDateTime now = LocalDateTime.now();
                yield bookingRepository.findByStatusAndHoldExpiresAtBetweenOrderByHoldExpiresAtAsc(
                        BookingStatus.PENDING, now, now.plusMinutes(EXPIRING_HOLD_MINUTES));
            }
        };
    }

    private static ActionQueueItemResponse toResponse(Booking booking, BigDecimal paidRental) {
        return ActionQueueItemResponse.builder()
                .bookingId(booking.getId())
                .bookingCode(booking.getBookingCode())
                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
                .status(booking.getStatus())
                .deliveryMethod(booking.getDeliveryMethod())
                .rentalStartDate(booking.getRentalStartDate())
                .rentalEndDate(booking.getRentalEndDate())
                .holdExpiresAt(booking.getHoldExpiresAt())
                .items(booking.getItems().stream().map(DashboardService::toQueueItem).toList())
                .totalRentalPrice(booking.getTotalRentalPrice())
                .totalDepositPrice(booking.getTotalDepositPrice())
                .isRentalPaid(paidRental.compareTo(booking.getTotalRentalPrice()) >= 0)
                .build();
    }

    private static QueueItem toQueueItem(BookingItem item) {
        return new QueueItem(item.getId(), item.getVariant().getProduct().getName(),
                "Size " + item.getVariant().getSize() + " - " + item.getVariant().getColor(), item.getProductItem().getItemCode());
    }
}
