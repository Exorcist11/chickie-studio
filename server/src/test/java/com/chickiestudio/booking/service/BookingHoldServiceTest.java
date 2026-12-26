package com.chickiestudio.booking.service;

import com.chickiestudio.customer.entity.Customer;
import com.chickiestudio.customer.service.CustomerService;
import com.chickiestudio.laundry.service.LaundryMaintenanceService;
import com.chickiestudio.promotion.dto.CouponApplyResponse;
import static org.mockito.Mockito.lenient;
import com.chickiestudio.setting.service.SystemSettingService;
import com.chickiestudio.support.TestServices;
import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.booking.dto.ExtendHoldRequest;
import com.chickiestudio.booking.dto.UpdateBookingStatusRequest;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.entity.BookingStatusHistory;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.booking.repository.BookingStatusHistoryRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.product.repository.ProductItemRepository;
import com.chickiestudio.product.repository.ProductVariantRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingHoldServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private BookingItemRepository bookingItemRepository;

    @Mock
    private ProductVariantRepository productVariantRepository;

    @Mock
    private ProductItemRepository productItemRepository;

    @Mock
    private BookingStatusHistoryRepository bookingStatusHistoryRepository;

    @Mock
    private EmailNotificationService emailNotificationService;

    @Mock
    private BookingDiscountService discountService;

    @Mock
    private CustomerService customerService;

    @Mock
    private LaundryMaintenanceService laundryService;

    private final SystemSettingService systemSettingService = TestServices.defaultSettings();

    private BookingService bookingService;

    private Booking pendingBooking;

    @BeforeEach
    void setUp() {
        bookingService = new BookingService(bookingRepository, bookingItemRepository, productVariantRepository,
                productItemRepository, bookingStatusHistoryRepository, emailNotificationService,
                new BookingAllocationService(productItemRepository, bookingItemRepository, systemSettingService),
                discountService, customerService, laundryService, systemSettingService);
        lenient().when(customerService.findOrCreateCustomer(any(), any(), any(), any()))
                .thenReturn(Customer.builder().id(1L).build());
        lenient().when(discountService.calculateOnlineDiscount(any(), any(), any()))
                .thenReturn(new CouponApplyResponse(null, BigDecimal.ZERO, BigDecimal.ZERO));

        pendingBooking = Booking.builder()
                .id(1L)
                .bookingCode("BK20261101-TEST")
                .customerName("Khách Hàng Test")
                .customerPhone("0981234567")
                .customerEmail("test@chickiestudio.com")
                .rentalStartDate(LocalDate.now().plusDays(1))
                .rentalEndDate(LocalDate.now().plusDays(2))
                .status(BookingStatus.PENDING)
                .totalRentalPrice(BigDecimal.valueOf(500000))
                .totalDepositPrice(BigDecimal.valueOf(1000000))
                .holdExpiresAt(LocalDateTime.now().plusMinutes(120))
                .extensionCount(0)
                .items(new ArrayList<>())
                .build();
    }

    // =========================================================================
    // 1. Tests Chuyển Đổi Trạng Thái & Xóa Hold Expiry (BR-02)
    // =========================================================================

    @Test
    @DisplayName("BR-02: updateBookingStatus chuyển sang CONFIRMED tự động xóa holdExpiresAt")
    void updateBookingStatus_ToConfirmed_ClearsHoldExpiresAt() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateBookingStatusRequest request = UpdateBookingStatusRequest.builder()
                .status(BookingStatus.CONFIRMED)
                .note("Đã nhận cọc chuyển khoản")
                .build();

        BookingResponse response = bookingService.updateBookingStatus(1L, request, "ADMIN");

        assertThat(response.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        assertThat(pendingBooking.getHoldExpiresAt()).isNull();
    }

    @Test
    @DisplayName("BR-02: updateBookingStatus chuyển sang DEPOSITED tự động xóa holdExpiresAt")
    void updateBookingStatus_ToDeposited_ClearsHoldExpiresAt() {
        Booking confirmedBooking = Booking.builder()
                .id(2L)
                .bookingCode("BK20261101-CONFIRMED")
                .customerName("Khách Hàng Confirmed")
                .customerPhone("0981234567")
                .rentalStartDate(LocalDate.now().plusDays(1))
                .rentalEndDate(LocalDate.now().plusDays(2))
                .status(BookingStatus.CONFIRMED)
                .holdExpiresAt(LocalDateTime.now().plusMinutes(60))
                .build();

        when(bookingRepository.findById(2L)).thenReturn(Optional.of(confirmedBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateBookingStatusRequest request = UpdateBookingStatusRequest.builder()
                .status(BookingStatus.DEPOSITED)
                .note("Đã nhận tiền cọc tại quầy")
                .build();

        BookingResponse response = bookingService.updateBookingStatus(2L, request, "STAFF");

        assertThat(response.getStatus()).isEqualTo(BookingStatus.DEPOSITED);
        assertThat(confirmedBooking.getHoldExpiresAt()).isNull();
    }

    // =========================================================================
    // 2. Tests Gia Hạn Giữ Chỗ (extendHold - BR-04)
    // =========================================================================

    @Test
    @DisplayName("BR-04: extendHold thành công gia hạn thêm 60 phút và tăng extensionCount lên 1")
    void extendHold_Success() {
        LocalDateTime originalExpiry = LocalDateTime.now().plusMinutes(60);
        pendingBooking.setHoldExpiresAt(originalExpiry);
        pendingBooking.setExtensionCount(0);

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(60)
                .reason("Khách gọi điện hẹn tối chuyển khoản")
                .build();

        BookingResponse response = bookingService.extendHold(1L, request, "nhanvien1");

        assertThat(response).isNotNull();
        assertThat(pendingBooking.getExtensionCount()).isEqualTo(1);
        assertThat(pendingBooking.getHoldExpiresAt()).isAfter(originalExpiry);

        ArgumentCaptor<BookingStatusHistory> historyCaptor = ArgumentCaptor.forClass(BookingStatusHistory.class);
        verify(bookingStatusHistoryRepository).save(historyCaptor.capture());
        BookingStatusHistory history = historyCaptor.getValue();
        assertThat(history.getAction()).isEqualTo("EXTEND_HOLD");
        assertThat(history.getChangedBy()).isEqualTo("nhanvien1");
        assertThat(history.getNote()).contains("Khách gọi điện hẹn tối chuyển khoản");
    }

    @Test
    @DisplayName("BR-04: extendHold với username = null thì mặc định changedBy là STAFF")
    void extendHold_NullUsername_DefaultsToStaff() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(30)
                .reason("Gia hạn hệ thống")
                .build();

        bookingService.extendHold(1L, request, null);

        ArgumentCaptor<BookingStatusHistory> historyCaptor = ArgumentCaptor.forClass(BookingStatusHistory.class);
        verify(bookingStatusHistoryRepository).save(historyCaptor.capture());
        assertThat(historyCaptor.getValue().getChangedBy()).isEqualTo("STAFF");
    }

    @Test
    @DisplayName("BR-04: extendHold khi đơn có holdExpiresAt và extensionCount ban đầu là null")
    void extendHold_NullExpiryAndCount_InitializesSafely() {
        pendingBooking.setHoldExpiresAt(null);
        pendingBooking.setExtensionCount(null);

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(45)
                .reason("Khách xin thêm 45 phút")
                .build();

        bookingService.extendHold(1L, request, "admin");

        assertThat(pendingBooking.getExtensionCount()).isEqualTo(1);
        assertThat(pendingBooking.getHoldExpiresAt()).isNotNull();
    }

    @Test
    @DisplayName("BR-04: extendHold khi hạn cũ đã quá giờ, tính dời hạn mới từ thời điểm hiện tại")
    void extendHold_WhenExpiryInPast_CalculatesFromNow() {
        LocalDateTime pastExpiry = LocalDateTime.now().minusMinutes(10);
        pendingBooking.setHoldExpiresAt(pastExpiry);
        pendingBooking.setExtensionCount(1);

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(30)
                .reason("Khách vừa gọi điện xin thêm 30 phút")
                .build();

        bookingService.extendHold(1L, request, "nhanvien1");

        assertThat(pendingBooking.getExtensionCount()).isEqualTo(2);
        assertThat(pendingBooking.getHoldExpiresAt()).isAfter(LocalDateTime.now().plusMinutes(25));
    }

    @Test
    @DisplayName("BR-04: extendHold ném lỗi BadRequestException nếu đơn không ở trạng thái PENDING")
    void extendHold_NotPending_ThrowsBadRequest() {
        pendingBooking.setStatus(BookingStatus.CONFIRMED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(60)
                .reason("Xin gia hạn")
                .build();

        assertThatThrownBy(() -> bookingService.extendHold(1L, request, "nhanvien1"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Chỉ có thể gia hạn thời gian giữ chỗ cho đơn thuê ở trạng thái PENDING");
    }

    @Test
    @DisplayName("BR-04: extendHold ném lỗi BadRequestException khi đã vượt quá 3 lần gia hạn")
    void extendHold_ExceedsMaxExtensions_ThrowsBadRequest() {
        pendingBooking.setExtensionCount(3);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(pendingBooking));

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(30)
                .reason("Gia hạn lần 4")
                .build();

        assertThatThrownBy(() -> bookingService.extendHold(1L, request, "nhanvien1"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("vượt quá số lần cho phép gia hạn cọc");
    }

    @Test
    @DisplayName("extendHold ném lỗi ResourceNotFoundException khi không tìm thấy đơn")
    void extendHold_NotFound_ThrowsNotFound() {
        when(bookingRepository.findById(999L)).thenReturn(Optional.empty());

        ExtendHoldRequest request = ExtendHoldRequest.builder()
                .additionalMinutes(30)
                .reason("Gia hạn")
                .build();

        assertThatThrownBy(() -> bookingService.extendHold(999L, request, "nhanvien1"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Không tìm thấy đơn đặt thuê");
    }

    // =========================================================================
    // 3. Tests Quét & Tự Động Giải Phóng Slot Quá Hạn (releaseExpiredHoldBookings)
    // =========================================================================

    @Test
    @DisplayName("BOK-007: releaseExpiredHoldBookings trả về 0 khi không có đơn nào quá hạn")
    void releaseExpiredHoldBookings_EmptyList_ReturnsZero() {
        when(bookingRepository.findByStatusAndHoldExpiresAtLessThanEqual(any(), any()))
                .thenReturn(Collections.emptyList());

        int released = bookingService.releaseExpiredHoldBookings(LocalDateTime.now());

        assertThat(released).isEqualTo(0);
        verify(bookingRepository, never()).save(any());
        verify(emailNotificationService, never()).sendBookingExpired(any());
    }

    @Test
    @DisplayName("BOK-007: releaseExpiredHoldBookings khi tham số now là null thì dùng thời điểm hiện tại")
    void releaseExpiredHoldBookings_NullNow_UsesCurrentTime() {
        when(bookingRepository.findByStatusAndHoldExpiresAtLessThanEqual(any(), any()))
                .thenReturn(Collections.emptyList());

        int released = bookingService.releaseExpiredHoldBookings(null);

        assertThat(released).isEqualTo(0);
        verify(bookingRepository).findByStatusAndHoldExpiresAtLessThanEqual(any(), any());
    }

    @Test
    @DisplayName("BOK-007: releaseExpiredHoldBookings hủy đơn quá hạn, xử lý cả đơn có note và không có note")
    void releaseExpiredHoldBookings_MultipleExpired_CancelsAndSendsEmail() {
        Booking expiredBooking1 = Booking.builder()
                .id(101L)
                .bookingCode("BK-EXP-01")
                .customerName("Khách Quá Hạn 1")
                .customerEmail("khach1@gmail.com")
                .status(BookingStatus.PENDING)
                .note("Ghi chú trước đó của khách")
                .holdExpiresAt(LocalDateTime.now().minusMinutes(5))
                .build();

        Booking expiredBooking2 = Booking.builder()
                .id(102L)
                .bookingCode("BK-EXP-02")
                .customerName("Khách Quá Hạn 2")
                .customerEmail("khach2@gmail.com")
                .status(BookingStatus.PENDING)
                .note(null)
                .holdExpiresAt(LocalDateTime.now().minusMinutes(20))
                .build();

        when(bookingRepository.findByStatusAndHoldExpiresAtLessThanEqual(any(), any()))
                .thenReturn(List.of(expiredBooking1, expiredBooking2));

        int released = bookingService.releaseExpiredHoldBookings(LocalDateTime.now());

        assertThat(released).isEqualTo(2);
        assertThat(expiredBooking1.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        assertThat(expiredBooking1.getNote()).contains("Ghi chú trước đó của khách");
        assertThat(expiredBooking1.getNote()).contains("Hệ thống tự động hủy do quá hạn đặt cọc");

        assertThat(expiredBooking2.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        assertThat(expiredBooking2.getNote()).isEqualTo("Hệ thống tự động hủy do quá hạn đặt cọc");

        ArgumentCaptor<BookingStatusHistory> historyCaptor = ArgumentCaptor.forClass(BookingStatusHistory.class);
        verify(bookingStatusHistoryRepository, times(2)).save(historyCaptor.capture());
        List<BookingStatusHistory> histories = historyCaptor.getAllValues();
        assertThat(histories.get(0).getAction()).isEqualTo("AUTO_CANCEL_EXPIRED_HOLD");
        assertThat(histories.get(0).getChangedBy()).isEqualTo("SYSTEM");

        verify(emailNotificationService).sendBookingExpired(expiredBooking1);
        verify(emailNotificationService).sendBookingExpired(expiredBooking2);
    }

    @Test
    @DisplayName("BOK-007: releaseExpiredHoldBookings tiếp tục xử lý an toàn khi gửi email phát sinh lỗi")
    void releaseExpiredHoldBookings_EmailFails_ContinuesSafely() {
        Booking expiredBooking = Booking.builder()
                .id(103L)
                .bookingCode("BK-EXP-03")
                .customerName("Khách Lỗi Email")
                .customerEmail("khach3@gmail.com")
                .status(BookingStatus.PENDING)
                .holdExpiresAt(LocalDateTime.now().minusMinutes(10))
                .build();

        when(bookingRepository.findByStatusAndHoldExpiresAtLessThanEqual(any(), any()))
                .thenReturn(List.of(expiredBooking));

        doThrow(new RuntimeException("Mail server down"))
                .when(emailNotificationService).sendBookingExpired(expiredBooking);

        int released = bookingService.releaseExpiredHoldBookings(LocalDateTime.now());

        assertThat(released).isEqualTo(1);
        assertThat(expiredBooking.getStatus()).isEqualTo(BookingStatus.CANCELLED);
        verify(bookingRepository).save(expiredBooking);
    }
}
