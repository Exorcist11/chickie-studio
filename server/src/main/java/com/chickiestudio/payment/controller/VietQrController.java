package com.chickiestudio.payment.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.payment.dto.VietQrResponse;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.payment.service.VietQrService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class VietQrController {

    private final VietQrService vietQrService;

    @GetMapping("/api/public/bookings/{code}/vietqr")
    public ResponseEntity<ApiResponse<VietQrResponse>> getPublicVietQr(
            @PathVariable String code, @RequestParam(defaultValue = "DEPOSIT") TransactionType type) {
        return ResponseEntity.ok(ApiResponse.success(vietQrService.getByBookingCode(code, type)));
    }

    @GetMapping("/api/admin/bookings/{id}/vietqr")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<VietQrResponse>> getAdminVietQr(
            @PathVariable Long id, @RequestParam(defaultValue = "DEPOSIT") TransactionType type) {
        return ResponseEntity.ok(ApiResponse.success(vietQrService.getByBookingId(id, type)));
    }
}
