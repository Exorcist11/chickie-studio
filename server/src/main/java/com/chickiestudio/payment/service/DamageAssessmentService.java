package com.chickiestudio.payment.service;

import com.chickiestudio.payment.dto.AssessDamageRequest;
import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.dto.DamageSummaryResponse;
import com.chickiestudio.payment.dto.LateFeeCalculationResponse;
import com.chickiestudio.payment.dto.VoidDamageRequest;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Service xử lý nghiệp vụ thẩm định hư hại, tính phụ phí trễ hạn và quản lý biên bản (PAY-003).
 */
public interface DamageAssessmentService {

    /**
     * Ghi nhận một biên bản hư hại hoặc phụ phí cho đơn đặt thuê (BR-01, BR-02).
     */
    DamageResponse assessDamage(AssessDamageRequest request, String currentUsername);

    /**
     * Lấy danh sách toàn bộ biên bản phụ phí của một đơn hàng.
     */
    List<DamageResponse> getDamagesByBooking(Long bookingId);

    /**
     * Tính toán tự động số tiền phạt trả trễ hạn đề xuất (BR-03).
     */
    LateFeeCalculationResponse calculateLateFee(Long bookingId, LocalDateTime returnTime);

    /**
     * Hủy bỏ một biên bản phụ phí do lập nhầm (chỉ dành cho Admin, BR-04).
     */
    DamageResponse voidDamage(Long damageId, VoidDamageRequest request, String currentUsername);

    /**
     * Lấy tóm tắt tổng phụ phí và danh sách biên bản của đơn hàng.
     */
    DamageSummaryResponse getDamageSummary(Long bookingId);
}
