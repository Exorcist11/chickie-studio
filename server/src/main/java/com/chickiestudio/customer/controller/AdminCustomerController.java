package com.chickiestudio.customer.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.util.SecurityUtils;
import com.chickiestudio.customer.dto.BlacklistRequest;
import com.chickiestudio.customer.dto.BlacklistResponse;
import com.chickiestudio.customer.dto.CreateCustomerNoteRequest;
import com.chickiestudio.customer.dto.CustomerDetailResponse;
import com.chickiestudio.customer.dto.CustomerNoteResponse;
import com.chickiestudio.customer.dto.CustomerSummaryResponse;
import com.chickiestudio.customer.dto.UpdateCustomerRequest;
import com.chickiestudio.customer.service.CustomerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/customers")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminCustomerController {

    private final CustomerService customerService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<CustomerSummaryResponse>>> getCustomers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean blacklisted,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(customerService.getCustomers(search, blacklisted, pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerDetailResponse>> getCustomer(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(customerService.getCustomer(id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<CustomerDetailResponse>> updateCustomer(
            @PathVariable Long id, @Valid @RequestBody UpdateCustomerRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật khách hàng thành công", customerService.updateCustomer(id, request)));
    }

    @PostMapping("/{id}/blacklist")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BlacklistResponse>> addToBlacklist(
            @PathVariable Long id, @Valid @RequestBody BlacklistRequest request) {
        BlacklistResponse response = customerService.addToBlacklist(id, request.reason(), SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Đã đưa khách hàng vào danh sách đen cảnh báo", response));
    }

    @DeleteMapping("/{id}/blacklist")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BlacklistResponse>> removeFromBlacklist(
            @PathVariable Long id, @Valid @RequestBody BlacklistRequest request) {
        BlacklistResponse response = customerService.removeFromBlacklist(id, request.reason(), SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Đã gỡ khách hàng khỏi danh sách đen", response));
    }

    @PostMapping("/{id}/notes")
    public ResponseEntity<ApiResponse<CustomerNoteResponse>> addNote(
            @PathVariable Long id, @Valid @RequestBody CreateCustomerNoteRequest request) {
        CustomerNoteResponse response = customerService.addNote(id, request.content(), SecurityUtils.currentUsername());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Thêm ghi chú nội bộ thành công", response));
    }

    @GetMapping("/{id}/notes")
    public ResponseEntity<ApiResponse<List<CustomerNoteResponse>>> getNotes(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(customerService.getNotes(id)));
    }
}
