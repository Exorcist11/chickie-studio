package com.chickiestudio.payment.mapper;

import com.chickiestudio.payment.dto.PaymentResponse;
import com.chickiestudio.payment.dto.RefundPaymentResponse;
import com.chickiestudio.payment.entity.Payment;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

/**
 * Mapper chuyển đổi giữa Payment entity và PaymentResponse, RefundPaymentResponse DTOs (PAY-001, PAY-002).
 */
@Mapper(componentModel = "spring")
public interface PaymentMapper {

    @Mapping(target = "bookingId", source = "booking.id")
    @Mapping(target = "bookingCode", source = "booking.bookingCode")
    PaymentResponse toResponse(Payment payment);

    List<PaymentResponse> toResponseList(List<Payment> payments);

    @Mapping(target = "paymentId", source = "id")
    @Mapping(target = "bookingId", source = "booking.id")
    @Mapping(target = "bookingCode", source = "booking.bookingCode")
    @Mapping(target = "bookingStatus", source = "booking.status")
    @Mapping(target = "refundedAt", source = "createdAt")
    RefundPaymentResponse toRefundResponse(Payment payment);
}
