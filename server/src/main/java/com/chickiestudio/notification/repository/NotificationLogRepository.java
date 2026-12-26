package com.chickiestudio.notification.repository;

import com.chickiestudio.notification.entity.NotificationLog;
import com.chickiestudio.notification.entity.NotificationTemplateType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {

    List<NotificationLog> findByBookingIdOrderBySentAtDesc(Long bookingId);

    Optional<NotificationLog> findFirstByBookingIdAndTemplateTypeOrderByIdDesc(Long bookingId, NotificationTemplateType templateType);

    List<NotificationLog> findByRecipientEmailOrderBySentAtDesc(String recipientEmail);
}
