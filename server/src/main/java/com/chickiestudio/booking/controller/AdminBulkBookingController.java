package com.chickiestudio.booking.controller;

import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.booking.dto.BulkCheckRequest;
import com.chickiestudio.booking.dto.BulkCreateRequest;
import com.chickiestudio.booking.dto.BulkPreviewResponse;
import com.chickiestudio.booking.dto.ChangeMemberVariantRequest;
import com.chickiestudio.booking.service.BulkBookingService;
import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.excel.ExcelUtils;
import com.chickiestudio.common.util.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin/bookings")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminBulkBookingController {

    private final BulkBookingService bulkBookingService;

    @GetMapping("/bulk-template")
    public ResponseEntity<byte[]> downloadTemplate() {
        return ExcelUtils.download(bulkBookingService.createTemplate(), "mau-danh-sach-nhom.xlsx");
    }

    @PostMapping(value = "/bulk-parse", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<BulkPreviewResponse>> parseExcel(
            @RequestParam("file") MultipartFile file,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate rentalStartDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate rentalEndDate
    ) {
        return ResponseEntity.ok(ApiResponse.success(bulkBookingService.parseExcel(file, rentalStartDate, rentalEndDate)));
    }

    @PostMapping("/bulk-check")
    public ResponseEntity<ApiResponse<BulkPreviewResponse>> checkAvailability(@Valid @RequestBody BulkCheckRequest request) {
        return ResponseEntity.ok(ApiResponse.success(bulkBookingService.checkAvailability(request)));
    }

    @PostMapping("/bulk-create")
    public ResponseEntity<ApiResponse<BookingResponse>> createGroupBooking(@Valid @RequestBody BulkCreateRequest request) {
        BookingResponse response = bulkBookingService.createGroupBooking(request, SecurityUtils.currentUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Tạo đơn nhóm thành công", response));
    }

    @GetMapping("/{id}/packing-list")
    public ResponseEntity<byte[]> downloadPackingList(@PathVariable Long id) {
        return ExcelUtils.download(bulkBookingService.exportPackingList(id), "phieu-giao-nhan-" + id + ".xlsx");
    }

    @PatchMapping("/{id}/items/{itemId}/variant")
    public ResponseEntity<ApiResponse<BookingResponse>> changeMemberVariant(
            @PathVariable Long id, @PathVariable Long itemId, @Valid @RequestBody ChangeMemberVariantRequest request) {
        BookingResponse response = bulkBookingService.changeMemberVariant(id, itemId, request, SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Đổi size thành công", response));
    }
}
