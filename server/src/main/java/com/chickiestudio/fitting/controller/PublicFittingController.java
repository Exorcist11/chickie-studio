package com.chickiestudio.fitting.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.fitting.dto.CancelFittingRequest;
import com.chickiestudio.fitting.dto.CreateFittingRequest;
import com.chickiestudio.fitting.dto.FittingResponse;
import com.chickiestudio.fitting.dto.FittingSlotResponse;
import com.chickiestudio.fitting.service.FittingAppointmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/public/fitting-appointments")
@RequiredArgsConstructor
public class PublicFittingController {

    private final FittingAppointmentService fittingService;

    @GetMapping("/available-slots")
    public ResponseEntity<ApiResponse<List<FittingSlotResponse>>> getAvailableSlots(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.success(fittingService.getAvailableSlots(date)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FittingResponse>> createAppointment(@Valid @RequestBody CreateFittingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đặt lịch thử đồ thành công", fittingService.createAppointment(request)));
    }

    @PostMapping("/cancel")
    public ResponseEntity<ApiResponse<FittingResponse>> cancelAppointment(@Valid @RequestBody CancelFittingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã hủy lịch thử đồ", fittingService.cancelByCustomer(request)));
    }
}
