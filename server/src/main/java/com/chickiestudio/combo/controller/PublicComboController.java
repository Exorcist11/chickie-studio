package com.chickiestudio.combo.controller;

import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.combo.dto.ComboResponse;
import com.chickiestudio.combo.dto.CreateComboBookingRequest;
import com.chickiestudio.combo.service.ComboBookingService;
import com.chickiestudio.combo.service.ComboService;
import com.chickiestudio.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicComboController {

    private final ComboService comboService;
    private final ComboBookingService comboBookingService;

    @GetMapping("/combos")
    public ResponseEntity<ApiResponse<List<ComboResponse>>> getCombos() {
        return ResponseEntity.ok(ApiResponse.success(comboService.getPublicCombos()));
    }

    @GetMapping("/combos/{idOrSlug}")
    public ResponseEntity<ApiResponse<ComboResponse>> getCombo(@PathVariable String idOrSlug) {
        return ResponseEntity.ok(ApiResponse.success(comboService.getPublicCombo(idOrSlug)));
    }

    @PostMapping("/bookings/combo")
    public ResponseEntity<ApiResponse<BookingResponse>> createComboBooking(@Valid @RequestBody CreateComboBookingRequest request) {
        BookingResponse response = comboBookingService.createComboBooking(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đặt thuê combo thành công! Mã đơn: " + response.getBookingCode(), response));
    }
}
