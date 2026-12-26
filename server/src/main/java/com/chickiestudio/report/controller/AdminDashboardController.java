package com.chickiestudio.report.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.report.dto.ActionQueueItemResponse;
import com.chickiestudio.report.dto.ActionQueueType;
import com.chickiestudio.report.dto.DashboardSummaryResponse;
import com.chickiestudio.report.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/dashboard")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminDashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getSummary() {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getSummary()));
    }

    @GetMapping("/action-queue")
    public ResponseEntity<ApiResponse<List<ActionQueueItemResponse>>> getActionQueue(@RequestParam ActionQueueType type) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getActionQueue(type)));
    }
}
