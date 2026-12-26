package com.chickiestudio.booking.controller;

import com.chickiestudio.booking.dto.BookingTrackingRequest;
import com.chickiestudio.booking.dto.HandoverResponse;
import com.chickiestudio.booking.service.HandoverService;
import com.chickiestudio.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Dùng POST để số điện thoại của khách không nằm trong URL và log truy cập. */
@RestController
@RequestMapping("/api/public/bookings")
@RequiredArgsConstructor
public class PublicHandoverController {

    private final HandoverService handoverService;

    @PostMapping("/handover-doc")
    public ResponseEntity<ApiResponse<List<HandoverResponse>>> getHandoverDocument(@Valid @RequestBody BookingTrackingRequest request) {
        return ResponseEntity.ok(ApiResponse.success(handoverService.getPublicHandovers(request)));
    }

    @PostMapping("/handover-confirm")
    public ResponseEntity<ApiResponse<HandoverResponse>> confirmReceipt(@Valid @RequestBody BookingTrackingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã xác nhận nhận đồ", handoverService.confirmReceipt(request)));
    }
}
