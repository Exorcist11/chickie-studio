package com.chickiestudio.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO phản hồi tổng hợp các khoản phụ phí và hư hại của đơn hàng (PAY-003).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DamageSummaryResponse {

    private Long bookingId;
    private String bookingCode;

    @Builder.Default
    private BigDecimal totalActiveDamages = BigDecimal.ZERO;

    private int totalDamagesCount;

    @Builder.Default
    private List<DamageResponse> damages = new ArrayList<>();
}
