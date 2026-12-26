package com.chickiestudio.fitting.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.fitting.dto.FittingResponse;
import com.chickiestudio.fitting.dto.UpdateFittingStatusRequest;
import com.chickiestudio.fitting.service.FittingAppointmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/fitting-appointments")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminFittingController {

    private final FittingAppointmentService fittingService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FittingResponse>>> getAppointments(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(ApiResponse.success(fittingService.getAppointments(from, to)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<FittingResponse>> updateStatus(
            @PathVariable Long id, @Valid @RequestBody UpdateFittingStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật lịch thử đồ thành công", fittingService.updateStatus(id, request.status())));
    }
}
