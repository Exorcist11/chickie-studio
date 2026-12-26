package com.chickiestudio.booking.controller;

import com.chickiestudio.booking.dto.HandoverRequest;
import com.chickiestudio.booking.dto.HandoverResponse;
import com.chickiestudio.booking.service.HandoverService;
import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.util.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/bookings/{id}")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminHandoverController {

    private final HandoverService handoverService;

    @GetMapping("/handovers")
    public ResponseEntity<ApiResponse<List<HandoverResponse>>> getHandovers(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(handoverService.getHandovers(id)));
    }

    @PostMapping("/handover")
    public ResponseEntity<ApiResponse<HandoverResponse>> deliver(@PathVariable Long id, @Valid @RequestBody HandoverRequest request) {
        HandoverResponse response = handoverService.deliver(id, request, SecurityUtils.currentUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Lập biên bản bàn giao thành công", response));
    }

    @PostMapping("/return-handover")
    public ResponseEntity<ApiResponse<HandoverResponse>> receiveReturn(@PathVariable Long id, @Valid @RequestBody HandoverRequest request) {
        HandoverResponse response = handoverService.receiveReturn(id, request, SecurityUtils.currentUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Lập biên bản nhận trả thành công", response));
    }
}
