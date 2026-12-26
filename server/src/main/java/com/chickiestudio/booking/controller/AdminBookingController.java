package com.chickiestudio.booking.controller;

import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.booking.dto.ExtendHoldRequest;
import com.chickiestudio.booking.dto.UpdateBookingStatusRequest;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.service.BookingService;
import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.util.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/bookings")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminBookingController {

    private final BookingService bookingService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<BookingResponse>>> getBookings(
            @RequestParam(required = false) BookingStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(required = false) Boolean todayDeliver,
            @RequestParam(required = false) Boolean todayReturn,
            @RequestParam(required = false) Boolean overdue,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<BookingResponse> page = bookingService.getBookingsForAdmin(
                status, search, startDate, endDate, todayDeliver, todayReturn, overdue, pageable
        );
        return ResponseEntity.ok(ApiResponse.success(page));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BookingResponse>> getBookingById(@PathVariable Long id) {
        BookingResponse booking = bookingService.getBookingById(id);
        return ResponseEntity.ok(ApiResponse.success(booking));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<BookingResponse>> updateBookingStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBookingStatusRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "STAFF";

        BookingResponse response = bookingService.updateBookingStatus(id, request, username);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái đơn thuê thành công", response));
    }

    @PostMapping("/check-overdue")
    public ResponseEntity<ApiResponse<Integer>> checkOverdueBookings() {
        int markedCount = bookingService.markOverdueBookings(LocalDate.now());
        return ResponseEntity.ok(ApiResponse.success("Kiểm tra và cập nhật đơn quá hạn thành công", markedCount));
    }

    @PostMapping("/{id}/extend-hold")
    public ResponseEntity<ApiResponse<BookingResponse>> extendHold(
            @PathVariable Long id,
            @Valid @RequestBody ExtendHoldRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "STAFF";

        BookingResponse response = bookingService.extendHold(id, request, username);
        return ResponseEntity.ok(ApiResponse.success("Gia hạn thời gian giữ chỗ thành công", response));
    }

    @PostMapping("/{id}/revoke-student-discount")
    public ResponseEntity<ApiResponse<BookingResponse>> revokeStudentDiscount(@PathVariable Long id) {
        BookingResponse response = bookingService.revokeStudentDiscount(id, SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Đã hủy ưu đãi học sinh - sinh viên", response));
    }

    @PostMapping("/release-expired-holds")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Integer>> releaseExpiredHolds() {
        int releasedCount = bookingService.releaseExpiredHoldBookings(java.time.LocalDateTime.now());
        return ResponseEntity.ok(ApiResponse.success("Quét và giải phóng đơn quá hạn cọc thành công", releasedCount));
    }
}
