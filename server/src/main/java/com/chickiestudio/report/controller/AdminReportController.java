package com.chickiestudio.report.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.excel.ExcelUtils;
import com.chickiestudio.common.util.SecurityUtils;
import com.chickiestudio.report.dto.CategoryUtilizationResponse;
import com.chickiestudio.report.dto.DeadStockResponse;
import com.chickiestudio.report.dto.ReportPeriod;
import com.chickiestudio.report.dto.RevenuePointResponse;
import com.chickiestudio.report.dto.RevenueSummaryResponse;
import com.chickiestudio.report.dto.TopProductResponse;
import com.chickiestudio.report.service.RevenueReportService;
import com.chickiestudio.report.service.WarehouseReportService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/reports")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminReportController {

    private final RevenueReportService revenueReportService;
    private final WarehouseReportService warehouseReportService;

    @GetMapping("/revenue-summary")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<RevenueSummaryResponse>> getRevenueSummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(ApiResponse.success(revenueReportService.getSummary(startDate, endDate, SecurityUtils.isAdmin())));
    }

    /** Biểu đồ và bảng chi tiết dùng chung một bộ số liệu. */
    @GetMapping({"/revenue-chart", "/revenue-details"})
    public ResponseEntity<ApiResponse<List<RevenuePointResponse>>> getRevenueChart(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "DAILY") ReportPeriod period) {
        return ResponseEntity.ok(ApiResponse.success(revenueReportService.getChart(startDate, endDate, period)));
    }

    @GetMapping("/revenue-export")
    public ResponseEntity<byte[]> exportRevenue(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ExcelUtils.download(revenueReportService.exportExcel(startDate, endDate),
                "Bao_cao_doanh_thu_" + startDate + "_" + endDate + ".xlsx");
    }

    @GetMapping("/top-products")
    public ResponseEntity<ApiResponse<List<TopProductResponse>>> getTopProducts(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "10") @Min(1) @Max(100) int limit) {
        return ResponseEntity.ok(ApiResponse.success(warehouseReportService.getTopProducts(startDate, endDate, limit)));
    }

    @GetMapping("/warehouse-utilization")
    public ResponseEntity<ApiResponse<List<CategoryUtilizationResponse>>> getUtilization(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(ApiResponse.success(warehouseReportService.getUtilization(startDate, endDate)));
    }

    @GetMapping("/dead-stock")
    public ResponseEntity<ApiResponse<List<DeadStockResponse>>> getDeadStock(
            @RequestParam(defaultValue = "30") @Min(1) @Max(3650) int inactiveDays) {
        return ResponseEntity.ok(ApiResponse.success(warehouseReportService.getDeadStock(inactiveDays)));
    }
}
