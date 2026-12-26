package com.chickiestudio.notification.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.HandoverType;
import com.chickiestudio.notification.dto.NotificationLogResponse;
import com.chickiestudio.notification.entity.NotificationTemplateType;

import java.math.BigDecimal;
import java.util.List;

public interface EmailNotificationService {

    void sendBookingConfirmation(Booking booking);

    void sendDepositReceived(Booking booking);

    void sendPickupReminder(Booking booking);

    void sendReturnReminder(Booking booking);

    void sendReturnCompleted(Booking booking);

    void sendBookingExpired(Booking booking);

    void sendBookingStatusNotification(Booking booking, com.chickiestudio.booking.entity.BookingStatus newStatus);

    void sendFittingConfirmation(String recipientEmail, String customerName, String appointmentTime, String note, String appointmentCode);

    void sendHandoverDocument(Booking booking, HandoverType type);

    void sendDepositRefunded(Booking booking, BigDecimal refundAmount, BigDecimal deductionAmount, String deductionReason, String paymentMethod, String bankTransactionId);

    void sendDamageAssessed(Booking booking, String damageCode, String damageType, BigDecimal feeAmount, String description, String evidenceImageUrl, String itemName);

    NotificationLogResponse resendEmail(Long bookingId, NotificationTemplateType templateType);

    List<NotificationLogResponse> getLogsByBookingId(Long bookingId);
}
