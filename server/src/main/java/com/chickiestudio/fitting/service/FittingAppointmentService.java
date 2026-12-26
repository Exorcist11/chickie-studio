package com.chickiestudio.fitting.service;

import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.common.util.PhoneUtils;
import com.chickiestudio.fitting.dto.CancelFittingRequest;
import com.chickiestudio.fitting.dto.CreateFittingRequest;
import com.chickiestudio.fitting.dto.FittingResponse;
import com.chickiestudio.fitting.dto.FittingResponse.WishlistProduct;
import com.chickiestudio.fitting.dto.FittingSlotResponse;
import com.chickiestudio.fitting.entity.FittingAppointment;
import com.chickiestudio.fitting.entity.FittingStatus;
import com.chickiestudio.fitting.repository.FittingAppointmentRepository;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;

/** Đặt lịch thử đồ: mỗi khung giờ 45 phút, tối đa 4 khách tương ứng 4 phòng thử (BOK-010 BR-01). */
@Slf4j
@Service
@RequiredArgsConstructor
public class FittingAppointmentService {

    private static final int ROOM_COUNT = 4;
    private static final int SLOT_MINUTES = 45;
    private static final int MAX_DAYS_AHEAD = 60;
    private static final int MAX_RANGE_DAYS = 62;
    private static final LocalTime OPENING_TIME = LocalTime.of(9, 0);
    private static final int SLOTS_PER_DAY = 12;
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    /** Mỗi giờ mở một khung 45 phút từ 09:00 đến 20:45, chừa 15 phút dọn phòng. */
    private static final List<LocalTime> SLOT_STARTS =
            Stream.iterate(OPENING_TIME, time -> time.plusHours(1)).limit(SLOTS_PER_DAY).toList();

    private final FittingAppointmentRepository appointmentRepository;
    private final ProductRepository productRepository;
    private final EmailNotificationService emailNotificationService;

    @Transactional(readOnly = true)
    public List<FittingSlotResponse> getAvailableSlots(LocalDate date) {
        Map<String, Long> bookedCounts = appointmentRepository.findByAppointmentDateAndStatusNot(date, FittingStatus.CANCELLED)
                .stream().collect(Collectors.groupingBy(FittingAppointment::getTimeSlot, Collectors.counting()));
        return SLOT_STARTS.stream().map(start -> {
            String slot = formatSlot(start);
            int remaining = isBookable(date, start) ? ROOM_COUNT - bookedCounts.getOrDefault(slot, 0L).intValue() : 0;
            return new FittingSlotResponse(slot, Math.max(0, remaining), remaining > 0);
        }).toList();
    }

    @Transactional
    public FittingResponse createAppointment(CreateFittingRequest request) {
        LocalTime start = SLOT_STARTS.stream()
                .filter(slot -> formatSlot(slot).equals(request.timeSlot()))
                .findFirst()
                .orElseThrow(() -> new BadRequestException("Khung giờ thử đồ không hợp lệ"));
        if (!isBookable(request.appointmentDate(), start)) {
            throw new BadRequestException("Vui lòng chọn khung giờ trong tương lai và không quá " + MAX_DAYS_AHEAD + " ngày");
        }
        List<Long> wishlist = request.wishlistProductIds() == null ? List.of() : request.wishlistProductIds().stream().distinct().toList();
        if (productRepository.findAllById(wishlist).size() != wishlist.size()) {
            throw new BadRequestException("Có mẫu đồ muốn thử không tồn tại");
        }

        FittingAppointment appointment = FittingAppointment.builder()
                .appointmentCode(generateCode(request.appointmentDate()))
                .customerName(request.customerName().trim())
                .customerPhone(PhoneUtils.normalize(request.customerPhone()))
                .customerEmail(request.customerEmail() == null || request.customerEmail().isBlank() ? null : request.customerEmail().trim())
                .appointmentDate(request.appointmentDate())
                .timeSlot(request.timeSlot())
                .roomNumber(findFreeRoom(request))
                .wishlistProductIds(wishlist)
                .note(request.note())
                .build();
        try {
            // Ràng buộc duy nhất (ngày, giờ, phòng) chặn trường hợp nhiều khách giữ cùng phòng một lúc
            appointmentRepository.saveAndFlush(appointment);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("Khung giờ vừa có khách khác đặt, vui lòng thử lại");
        }
        emailNotificationService.sendFittingConfirmation(
                appointment.getCustomerEmail(), appointment.getCustomerName(),
                appointment.getTimeSlot() + ", ngày " + appointment.getAppointmentDate().format(DATE_FORMAT),
                appointment.getNote(), appointment.getAppointmentCode());
        return toResponses(List.of(appointment)).get(0);
    }

    @Transactional
    public FittingResponse cancelByCustomer(CancelFittingRequest request) {
        FittingAppointment appointment = appointmentRepository.findByAppointmentCode(request.appointmentCode().trim())
                .filter(found -> PhoneUtils.matches(found.getCustomerPhone(), request.phone()))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch hẹn. Vui lòng kiểm tra mã hẹn và số điện thoại"));
        if (appointment.getStatus() != FittingStatus.CONFIRMED) {
            throw new BadRequestException("Lịch hẹn này không thể hủy");
        }
        return changeStatus(appointment, FittingStatus.CANCELLED);
    }

    @Transactional(readOnly = true)
    public List<FittingResponse> getAppointments(LocalDate from, LocalDate to) {
        if (to.isBefore(from) || to.isAfter(from.plusDays(MAX_RANGE_DAYS))) {
            throw new BadRequestException("Khoảng ngày xem lịch không hợp lệ (tối đa " + MAX_RANGE_DAYS + " ngày)");
        }
        return toResponses(appointmentRepository.findByAppointmentDateBetweenOrderByAppointmentDateAscTimeSlotAscRoomNumberAsc(from, to));
    }

    @Transactional
    public FittingResponse updateStatus(Long id, FittingStatus status) {
        FittingAppointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lịch hẹn với ID: " + id));
        if (!appointment.getStatus().canTransitionTo(status)) {
            throw new BadRequestException("Không thể chuyển lịch hẹn từ " + appointment.getStatus() + " sang " + status);
        }
        return changeStatus(appointment, status);
    }

    private FittingResponse changeStatus(FittingAppointment appointment, FittingStatus status) {
        appointment.setStatus(status);
        if (status == FittingStatus.CANCELLED) {
            appointment.setRoomNumber(null);
        }
        appointmentRepository.save(appointment);
        log.info("Lịch thử đồ {} chuyển sang {}", appointment.getAppointmentCode(), status);
        return toResponses(List.of(appointment)).get(0);
    }

    private int findFreeRoom(CreateFittingRequest request) {
        Set<Integer> usedRooms = new HashSet<>();
        String phone = PhoneUtils.normalize(request.customerPhone());
        appointmentRepository.findByAppointmentDateAndStatusNot(request.appointmentDate(), FittingStatus.CANCELLED).stream()
                .filter(booked -> booked.getTimeSlot().equals(request.timeSlot()))
                .forEach(booked -> {
                    if (booked.getCustomerPhone().equals(phone)) {
                        throw new ConflictException("Số điện thoại này đã có lịch hẹn trong khung giờ đã chọn");
                    }
                    usedRooms.add(booked.getRoomNumber());
                });
        return IntStream.rangeClosed(1, ROOM_COUNT)
                .filter(room -> !usedRooms.contains(room))
                .findFirst()
                .orElseThrow(() -> new ConflictException("Khung giờ này đã kín chỗ, vui lòng chọn khung giờ khác"));
    }

    private List<FittingResponse> toResponses(List<FittingAppointment> appointments) {
        Set<Long> productIds = appointments.stream()
                .flatMap(appointment -> wishlistOf(appointment).stream()).collect(Collectors.toSet());
        Map<Long, Product> products = productRepository.findAllById(productIds).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        return appointments.stream().map(appointment -> new FittingResponse(
                appointment.getId(), appointment.getAppointmentCode(), appointment.getCustomerName(),
                appointment.getCustomerPhone(), appointment.getCustomerEmail(), appointment.getAppointmentDate(),
                appointment.getTimeSlot(), appointment.getRoomNumber(), appointment.getStatus(), appointment.getNote(),
                wishlistOf(appointment).stream()
                        .filter(products::containsKey)
                        .map(id -> new WishlistProduct(id, products.get(id).getName()))
                        .toList())).toList();
    }

    private static List<Long> wishlistOf(FittingAppointment appointment) {
        return appointment.getWishlistProductIds() == null ? List.of() : appointment.getWishlistProductIds();
    }

    private String generateCode(LocalDate date) {
        String prefix = "FIT-" + date.format(DateTimeFormatter.BASIC_ISO_DATE) + "-";
        String code;
        do {
            code = prefix + UUID.randomUUID().toString().substring(0, 5).toUpperCase(Locale.ROOT);
        } while (appointmentRepository.existsByAppointmentCode(code));
        return code;
    }

    private static boolean isBookable(LocalDate date, LocalTime start) {
        LocalDate today = LocalDate.now();
        if (date.isBefore(today) || date.isAfter(today.plusDays(MAX_DAYS_AHEAD))) {
            return false;
        }
        return date.isAfter(today) || start.isAfter(LocalTime.now());
    }

    private static String formatSlot(LocalTime start) {
        return start.format(TIME_FORMAT) + " - " + start.plusMinutes(SLOT_MINUTES).format(TIME_FORMAT);
    }
}
