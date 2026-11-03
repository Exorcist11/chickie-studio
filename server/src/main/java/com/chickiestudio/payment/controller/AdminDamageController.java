package com.chickiestudio.payment.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.payment.dto.AssessDamageRequest;
import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.dto.DamageSummaryResponse;
import com.chickiestudio.payment.dto.LateFeeCalculationResponse;
import com.chickiestudio.payment.dto.VoidDamageRequest;
import com.chickiestudio.payment.service.DamageAssessmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

/**
 * REST Controller quản lý biên bản hư hại, thẩm định phụ phí và phạt trễ hạn (PAY-003).
 */
@RestController
@RequestMapping("/api/admin/damages")
@RequiredArgsConstructor
public class AdminDamageController {

    private final DamageAssessmentService damageAssessmentService;

    @PostMapping("/assess")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<DamageResponse>> assessDamage(
            @Valid @RequestBody AssessDamageRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "STAFF";

        DamageResponse response = damageAssessmentService.assessDamage(request, username);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Ghi nhận biên bản hư hại / phụ phí thành công", response));
    }

    @GetMapping("/booking/{bookingId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<DamageResponse>>> getDamagesByBooking(
            @PathVariable Long bookingId
    ) {
        List<DamageResponse> response = damageAssessmentService.getDamagesByBooking(bookingId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/calculate-late-fee/{bookingId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<LateFeeCalculationResponse>> calculateLateFee(
            @PathVariable Long bookingId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime returnTime
    ) {
        LateFeeCalculationResponse response = damageAssessmentService.calculateLateFee(bookingId, returnTime);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/{id}/void")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<DamageResponse>> voidDamage(
            @PathVariable Long id,
            @Valid @RequestBody VoidDamageRequest request,
            Authentication authentication
    ) {
        String username = (authentication != null && authentication.getName() != null)
                ? authentication.getName()
                : "ADMIN";

        DamageResponse response = damageAssessmentService.voidDamage(id, request, username);
        return ResponseEntity.ok(ApiResponse.success("Hủy biên bản hư hại thành công", response));
    }

    @GetMapping("/summary/{bookingId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<DamageSummaryResponse>> getDamageSummary(
            @PathVariable Long bookingId
    ) {
        DamageSummaryResponse response = damageAssessmentService.getDamageSummary(bookingId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
