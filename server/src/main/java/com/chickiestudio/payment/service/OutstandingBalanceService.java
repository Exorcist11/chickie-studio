package com.chickiestudio.payment.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.payment.dto.PayableAmount;
import com.chickiestudio.payment.entity.PaymentStatus;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.payment.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/** Tính số tiền còn thiếu từ dữ liệu thật của đơn, không nhận số tiền từ trình duyệt (PAY-004 BR-03). */
@Service
@RequiredArgsConstructor
public class OutstandingBalanceService {

    private final PaymentRepository paymentRepository;

    public BigDecimal getRemaining(Booking booking, TransactionType type) {
        BigDecimal total = type == TransactionType.DEPOSIT ? booking.getTotalDepositPrice() : booking.getTotalRentalPrice();
        BigDecimal paid = paymentRepository.sumAmountByBookingIdAndTransactionTypeAndStatus(booking.getId(), type, PaymentStatus.SUCCESS);
        return total.subtract(paid).max(BigDecimal.ZERO);
    }

    /** Trả về tiền cọc còn thiếu; nếu đã đủ cọc hoặc khách chọn trả tiền thuê thì trả về tiền thuê còn lại. */
    public PayableAmount getPayable(Booking booking, TransactionType requestedType) {
        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.COMPLETED) {
            throw new BadRequestException("Đơn thuê đã hủy hoặc đã hoàn tất, không cần thanh toán");
        }
        if (requestedType != TransactionType.RENTAL_FEE) {
            BigDecimal deposit = getRemaining(booking, TransactionType.DEPOSIT);
            if (deposit.signum() > 0) {
                return new PayableAmount(TransactionType.DEPOSIT, deposit);
            }
        }
        BigDecimal rental = getRemaining(booking, TransactionType.RENTAL_FEE);
        if (rental.signum() == 0) {
            throw new BadRequestException("Đơn thuê đã thanh toán đủ");
        }
        return new PayableAmount(TransactionType.RENTAL_FEE, rental);
    }
}
