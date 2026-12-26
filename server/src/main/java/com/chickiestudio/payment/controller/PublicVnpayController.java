package com.chickiestudio.payment.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.payment.dto.CreateVnpayUrlRequest;
import com.chickiestudio.payment.dto.VnpayIpnResponse;
import com.chickiestudio.payment.dto.VnpayUrlResponse;
import com.chickiestudio.payment.service.VnpayService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.Map;

@RestController
@RequestMapping("/api/public/payments/vnpay")
@RequiredArgsConstructor
public class PublicVnpayController {

    private final VnpayService vnpayService;

    @PostMapping("/create-url")
    public ResponseEntity<ApiResponse<VnpayUrlResponse>> createUrl(
            @Valid @RequestBody CreateVnpayUrlRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.success("Tạo URL thanh toán thành công",
                vnpayService.createPaymentUrl(request, httpRequest.getRemoteAddr())));
    }

    /** VNPay yêu cầu phản hồi đúng định dạng riêng nên không bọc trong ApiResponse. */
    @GetMapping("/ipn")
    public ResponseEntity<VnpayIpnResponse> handleIpn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(vnpayService.handleIpn(params));
    }

    @GetMapping("/return")
    public ResponseEntity<Void> handleReturn(@RequestParam Map<String, String> params) {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(vnpayService.buildReturnRedirect(params)))
                .build();
    }
}
