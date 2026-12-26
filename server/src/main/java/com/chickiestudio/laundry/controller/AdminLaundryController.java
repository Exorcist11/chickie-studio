package com.chickiestudio.laundry.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.util.SecurityUtils;
import com.chickiestudio.laundry.dto.CompleteTaskRequest;
import com.chickiestudio.laundry.dto.LaundryActionResponse;
import com.chickiestudio.laundry.dto.LaundryQueueItemResponse;
import com.chickiestudio.laundry.dto.LaundrySummaryResponse;
import com.chickiestudio.laundry.dto.SendVendorRequest;
import com.chickiestudio.laundry.dto.TransferRepairRequest;
import com.chickiestudio.laundry.dto.UpdateTaskRequest;
import com.chickiestudio.laundry.service.LaundryMaintenanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/laundry-maintenance")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminLaundryController {

    private static final String LAUNDRY_FILTER = "LAUNDRY";

    private final LaundryMaintenanceService laundryService;

    @GetMapping("/queue")
    public ResponseEntity<ApiResponse<List<LaundryQueueItemResponse>>> getQueue(
            @RequestParam(required = false) String taskType,
            @RequestParam(defaultValue = "false") boolean urgent
    ) {
        Boolean laundry = taskType == null ? null : LAUNDRY_FILTER.equalsIgnoreCase(taskType);
        return ResponseEntity.ok(ApiResponse.success(laundryService.getQueue(laundry, urgent)));
    }

    @GetMapping("/conflicts")
    public ResponseEntity<ApiResponse<List<LaundryQueueItemResponse>>> getConflicts() {
        return ResponseEntity.ok(ApiResponse.success(laundryService.getQueue(null, true)));
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<LaundrySummaryResponse>> getSummary() {
        return ResponseEntity.ok(ApiResponse.success(laundryService.getSummary()));
    }

    @PostMapping("/send-vendor")
    public ResponseEntity<ApiResponse<LaundryQueueItemResponse>> sendToVendor(@Valid @RequestBody SendVendorRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã ghi nhận gửi đồ ra đơn vị ngoài", laundryService.sendToVendor(request)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<LaundryQueueItemResponse>> updateTask(
            @PathVariable Long id, @Valid @RequestBody UpdateTaskRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật phiếu thành công", laundryService.updateTask(id, request)));
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<LaundryActionResponse>> complete(
            @PathVariable Long id, @Valid @RequestBody CompleteTaskRequest request) {
        LaundryActionResponse response = laundryService.complete(id, request.qualityNote(), SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Nghiệm thu trang phục thành công, đồ đã sẵn sàng cho thuê", response));
    }

    @PostMapping("/{id}/transfer-repair")
    public ResponseEntity<ApiResponse<LaundryActionResponse>> transferToRepair(
            @PathVariable Long id, @Valid @RequestBody TransferRepairRequest request) {
        LaundryActionResponse response = laundryService.transferToRepair(id, request.issueDescription(), SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Đã chuyển món đồ sang hàng đợi sửa chữa", response));
    }

    @PostMapping("/{id}/retire")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<LaundryActionResponse>> retire(
            @PathVariable Long id, @Valid @RequestBody TransferRepairRequest request) {
        LaundryActionResponse response = laundryService.retire(id, request.issueDescription(), SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Đã chuyển món đồ sang ngừng cho thuê", response));
    }
}
