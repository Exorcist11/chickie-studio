package com.chickiestudio.promotion.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.promotion.dto.CouponResponse;
import com.chickiestudio.promotion.dto.CreateCouponRequest;
import com.chickiestudio.promotion.dto.UpdateCouponStatusRequest;
import com.chickiestudio.promotion.service.CouponService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/coupons")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminCouponController {

    private final CouponService couponService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CouponResponse>>> getCoupons() {
        return ResponseEntity.ok(ApiResponse.success(couponService.getCoupons()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CouponResponse>> createCoupon(@Valid @RequestBody CreateCouponRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo mã giảm giá thành công", couponService.createCoupon(request)));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<CouponResponse>> updateStatus(
            @PathVariable Long id, @Valid @RequestBody UpdateCouponStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái mã giảm giá thành công",
                couponService.updateStatus(id, request.isActive())));
    }
}
