package com.chickiestudio.booking.service;

import com.chickiestudio.booking.dto.BookingTrackingRequest;
import com.chickiestudio.booking.dto.HandoverRequest;
import com.chickiestudio.booking.dto.HandoverResponse;
import com.chickiestudio.booking.dto.UpdateBookingStatusRequest;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingHandover;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.entity.HandoverType;
import com.chickiestudio.booking.repository.BookingHandoverRepository;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.upload.service.UploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;

/** Biên bản bàn giao và nhận trả đồ kèm ảnh, chữ ký điện tử (BOK-009). */
@Service
@RequiredArgsConstructor
public class HandoverService {

    private static final String PNG_DATA_URL_PREFIX = "data:image/png;base64,";
    private static final String STORE_PICKUP = "PICKUP_STORE";

    private final BookingRepository bookingRepository;
    private final BookingHandoverRepository handoverRepository;
    private final BookingService bookingService;
    private final UploadService uploadService;
    private final EmailNotificationService emailNotificationService;

    /** Lập biên bản giao đồ và chuyển đơn sang DELIVERED. */
    @Transactional
    public HandoverResponse deliver(Long bookingId, HandoverRequest request, String username) {
        Booking booking = getBooking(bookingId);
        if (booking.getStatus() != BookingStatus.DEPOSITED) {
            throw new BadRequestException("Chỉ có thể bàn giao đồ cho đơn đã đặt cọc");
        }
        // Khách nhận qua đơn vị vận chuyển không ký tại quầy mà xác nhận trên trang tra cứu đơn
        if (STORE_PICKUP.equals(booking.getDeliveryMethod()) && !hasSignature(request)) {
            throw new BadRequestException("Vui lòng để khách ký xác nhận trước khi bàn giao đồ");
        }
        return createHandover(booking, HandoverType.DELIVERY, BookingStatus.DELIVERED, request, username);
    }

    /** Lập biên bản nhận trả và chuyển đơn sang RETURNED. */
    @Transactional
    public HandoverResponse receiveReturn(Long bookingId, HandoverRequest request, String username) {
        Booking booking = getBooking(bookingId);
        if (booking.getStatus() != BookingStatus.DELIVERED && booking.getStatus() != BookingStatus.OVERDUE) {
            throw new BadRequestException("Chỉ có thể nhận trả đồ cho đơn đang thuê hoặc quá hạn");
        }
        return createHandover(booking, HandoverType.RETURN, BookingStatus.RETURNED, request, username);
    }

    @Transactional(readOnly = true)
    public List<HandoverResponse> getHandovers(Long bookingId) {
        getBooking(bookingId);
        return handoverRepository.findByBookingIdOrderByIdAsc(bookingId).stream()
                .map(handover -> toResponse(handover, handover.getCreatedBy()))
                .toList();
    }

    /** Biên bản cho khách; cần đúng mã đơn và số điện thoại vì có ảnh và chữ ký. */
    @Transactional(readOnly = true)
    public List<HandoverResponse> getPublicHandovers(BookingTrackingRequest request) {
        Booking booking = bookingService.findVerifiedBooking(request.getBookingCode(), request.getPhone());
        return handoverRepository.findByBookingIdOrderByIdAsc(booking.getId()).stream()
                .map(handover -> toResponse(handover, null))
                .toList();
    }

    @Transactional
    public HandoverResponse confirmReceipt(BookingTrackingRequest request) {
        Booking booking = bookingService.findVerifiedBooking(request.getBookingCode(), request.getPhone());
        BookingHandover handover = handoverRepository
                .findFirstByBookingIdAndTypeOrderByIdDesc(booking.getId(), HandoverType.DELIVERY)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn thuê chưa có biên bản bàn giao"));
        if (handover.getCustomerConfirmedAt() == null) {
            handover.setCustomerConfirmedAt(LocalDateTime.now());
            handoverRepository.save(handover);
        }
        return toResponse(handover, null);
    }

    private HandoverResponse createHandover(
            Booking booking, HandoverType type, BookingStatus targetStatus, HandoverRequest request, String username) {
        String signatureUrl = hasSignature(request) ? saveSignature(request.signatureDataUrl()) : null;
        BookingHandover handover = handoverRepository.save(BookingHandover.builder()
                .bookingId(booking.getId())
                .type(type)
                .evidenceImages(request.evidenceImages())
                .customerSignatureUrl(signatureUrl)
                .staffNote(request.staffNote())
                .customerConfirmedAt(signatureUrl != null ? LocalDateTime.now() : null)
                .createdBy(username)
                .build());

        UpdateBookingStatusRequest statusRequest = new UpdateBookingStatusRequest();
        statusRequest.setStatus(targetStatus);
        statusRequest.setNote("Biên bản số BB-" + handover.getId());
        bookingService.updateBookingStatus(booking.getId(), statusRequest, username);
        emailNotificationService.sendHandoverDocument(booking, type);
        return toResponse(handover, username);
    }

    private String saveSignature(String dataUrl) {
        if (!dataUrl.startsWith(PNG_DATA_URL_PREFIX)) {
            throw new BadRequestException("Chữ ký phải là ảnh PNG");
        }
        try {
            return uploadService.storeImage(Base64.getDecoder().decode(dataUrl.substring(PNG_DATA_URL_PREFIX.length())), "chu-ky").getUrl();
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Dữ liệu chữ ký không hợp lệ");
        }
    }

    private static boolean hasSignature(HandoverRequest request) {
        return request.signatureDataUrl() != null && !request.signatureDataUrl().isBlank();
    }

    private Booking getBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + id));
    }

    private static HandoverResponse toResponse(BookingHandover handover, String createdBy) {
        return new HandoverResponse(handover.getId(), handover.getType(), handover.getEvidenceImages(),
                handover.getCustomerSignatureUrl(), handover.getStaffNote(), handover.getCustomerConfirmedAt(),
                createdBy, handover.getCreatedAt());
    }
}
