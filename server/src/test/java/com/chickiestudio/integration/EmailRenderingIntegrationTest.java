package com.chickiestudio.integration;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.HandoverType;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.notification.entity.NotificationTemplateType;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.support.IntegrationTest;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.HttpMethod;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.TestPropertySource;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Render mẫu email thật bằng Thymeleaf để bắt lỗi biến và lazy loading. */
@TestPropertySource(properties = {"chickie.mail.enabled=true", "spring.datasource.url=jdbc:h2:mem:email;DB_CLOSE_DELAY=-1;MODE=MySQL"})
class EmailRenderingIntegrationTest extends IntegrationTest {

    @MockBean
    private JavaMailSender mailSender;
    @Autowired
    private EmailNotificationService emailService;

    private Booking booking;

    @BeforeEach
    void setUp() throws Exception {
        when(mailSender.createMimeMessage()).thenAnswer(invocation -> new MimeMessage((Session) null));
        booking = createBooking(createProduct(CategoryType.COSTUME, 1, "M"), newPhone(), LocalDate.now().plusDays(3), LocalDate.now().plusDays(4));
        verify(mailSender, timeout(8000)).send(org.mockito.ArgumentMatchers.any(MimeMessage.class));
    }

    private String render(Consumer<EmailNotificationService> call) throws Exception {
        clearInvocations(mailSender);
        call.accept(emailService);
        ArgumentCaptor<MimeMessage> sent = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender, timeout(8000)).send(sent.capture());
        String html = text(sent.getValue().getContent());
        assertThat(html).doesNotContain("${", " th:", "null");
        return html;
    }

    private static String text(Object content) throws Exception {
        if (content instanceof MimeMultipart parts) {
            StringBuilder builder = new StringBuilder();
            for (int i = 0; i < parts.getCount(); i++) {
                builder.append(text(parts.getBodyPart(i).getContent()));
            }
            return builder.toString();
        }
        return String.valueOf(content);
    }

    @Test
    void bookingEmails_renderWithRealData() throws Exception {
        String code = booking.getBookingCode();
        assertThat(render(s -> s.sendBookingConfirmation(booking))).contains(code);
        assertThat(render(s -> s.sendDepositRefunded(booking, new BigDecimal("400000"), new BigDecimal("100000"), "Giặt vết bẩn", "CASH", null)))
                .contains("Giặt vết bẩn", "Tiền mặt tại quầy");
        assertThat(render(s -> s.sendDepositRefunded(booking, null, null, null, "BANK_TRANSFER", "FT123"))).contains("Chuyển khoản");
        assertThat(render(s -> s.sendDamageAssessed(booking, "DMG-1", "TORN_SEAM", new BigDecimal("150000"), "Rách tà", "/uploads/images/a.jpg", "Áo dài")))
                .contains("DMG-1", "Rách tà", "/uploads/images/a.jpg");
        assertThat(render(s -> s.sendDamageAssessed(booking, "DMG-2", "LATE_FEE", null, null, null, null))).contains("DMG-2");
        assertThat(render(s -> s.sendHandoverDocument(booking, HandoverType.DELIVERY))).contains(code);
        assertThat(render(s -> s.sendFittingConfirmation("a@example.com", "Mai", "09:00 - 09:45", null, "FIT-1"))).contains("FIT-1");
        for (String status : new String[]{"PICKUP_REMINDER", "RETURN_REMINDER", "DEPOSIT_RECEIVED", "RETURN_COMPLETED"}) {
            NotificationTemplateType type = NotificationTemplateType.valueOf(status);
            assertThat(render(s -> s.resendEmail(booking.getId(), type))).as(status).contains(code);
        }
    }

    @Test
    void resendEndpoint_returnsRealResult() throws Exception {
        String url = "/api/admin/bookings/" + booking.getId();
        assertThat(staff(HttpMethod.POST, url + "/resend-email", Map.of("templateType", "BOOKING_CONFIRMATION")).data().path("status").asText())
                .isEqualTo("SENT");
        org.mockito.Mockito.doThrow(new org.springframework.mail.MailSendException("SMTP lỗi"))
                .when(mailSender).send(org.mockito.ArgumentMatchers.any(MimeMessage.class));
        assertThat(staff(HttpMethod.POST, url + "/resend-email", Map.of("templateType", "BOOKING_CONFIRMATION")).data().path("status").asText())
                .isEqualTo("FAILED");
        assertThat(staff(HttpMethod.GET, url + "/notifications", null).data().size()).isGreaterThanOrEqualTo(3);
    }
}
