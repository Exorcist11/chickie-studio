package com.chickiestudio.promotion.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.promotion.dto.ApplyCouponRequest;
import com.chickiestudio.promotion.dto.CouponApplyResponse;
import com.chickiestudio.promotion.service.CouponService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/coupons")
@RequiredArgsConstructor
public class PublicCouponController {

    private final CouponService couponService;

    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<CouponApplyResponse>> applyCoupon(@Valid @RequestBody ApplyCouponRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Áp dụng mã giảm giá thành công", couponService.previewCoupon(request)));
    }
}
