package com.chickiestudio.integration;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

import com.chickiestudio.notification.repository.NotificationLogRepository;
import com.chickiestudio.notification.task.DailyBookingTask;
import org.springframework.beans.factory.annotation.Autowired;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

/** Khách hàng, giặt ủi, dashboard, báo cáo, lịch thử đồ và tác vụ hằng ngày. */
class OperationsIntegrationTest extends IntegrationTest {

    private static final LocalDate TODAY = LocalDate.now();

    @Autowired
    private DailyBookingTask dailyBookingTask;
    @Autowired
    private NotificationLogRepository notificationLogRepository;

    private Response get200(String url) throws Exception {
        Response response = admin(HttpMethod.GET, url, null);
        assertOk(response);
        return response;
    }

    @Test
    void customer_blacklisted_cannotBookOnline() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 3, "M");
        String phone = newPhone();
        Booking booking = createBooking(product, phone, TODAY.plusDays(3), TODAY.plusDays(3));
        String url = "/api/admin/customers/" + booking.getCustomerId();
        assertThat(get200("/api/admin/customers?search=" + phone).data().path("content")).hasSize(1);
        assertOk(staff(HttpMethod.POST, url + "/notes", Map.of("content", "Khách dễ tính")));
        assertThat(get200(url + "/notes").data()).hasSize(1);
        assertOk(staff(HttpMethod.PUT, url, Map.of("fullName", "Tên Mới", "phone", phone, "email", "moi@example.com")));
        assertStatus(staff(HttpMethod.POST, url + "/blacklist", Map.of("reason", "Làm mất đồ nhiều lần")), 403);
        assertOk(admin(HttpMethod.POST, url + "/blacklist", Map.of("reason", "Làm mất đồ nhiều lần")));
        Map<String, Object> request = bookingRequest(product, "+84" + phone.substring(1), TODAY.plusDays(9), TODAY.plusDays(9));
        assertStatus(guest(HttpMethod.POST, "/api/public/bookings", request), 403);
        assertThat(get200("/api/admin/customers?blacklisted=true").data().path("content")).isNotEmpty();
        assertThat(get200("/api/admin/bookings/" + booking.getId()).data().path("isBlacklisted").asBoolean()).isTrue();
        assertOk(admin(HttpMethod.DELETE, url + "/blacklist", Map.of("reason", "Đã bồi thường đầy đủ")));
        assertOk(guest(HttpMethod.POST, "/api/public/bookings", request));
        assertThat(get200(url).data().path("orders")).hasSize(2);
        assertStatus(admin(HttpMethod.GET, "/api/admin/customers/99999999", null), 404);
    }

    @Test
    void returnedItems_goThroughLaundryRepairAndRetire() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 1, "M");
        Booking booking = createBooking(product, newPhone(), TODAY, TODAY);
        completeBooking(booking);
        String barcode = product.getVariants().get(0).getSku() + "-0";
        String base = "/api/admin/laundry-maintenance";
        long logId = findLog(barcode);
        Map<String, Object> vendor = Map.of("logId", logId, "vendorName", "Tiệm giặt A", "cost", 50000, "issueDescription", "Ố vai");
        assertOk(staff(HttpMethod.POST, base + "/send-vendor", vendor));
        assertStatus(staff(HttpMethod.POST, base + "/send-vendor", Map.of("logId", logId, "vendorName", "A",
                "expectedReadyDate", TODAY.minusDays(1).toString())), 400);
        assertOk(staff(HttpMethod.PATCH, base + "/" + logId, Map.of("cost", 70000, "expectedReadyDate", TODAY.plusDays(2).toString())));
        assertOk(staff(HttpMethod.POST, base + "/" + logId + "/transfer-repair", Map.of("issueDescription", "Rách gấu")));
        long repairId = findLog(barcode);
        assertThat(repairId).isNotEqualTo(logId);
        assertStatus(staff(HttpMethod.POST, base + "/" + repairId + "/transfer-repair", Map.of("issueDescription", "x")), 400);
        assertStatus(staff(HttpMethod.POST, base + "/" + repairId + "/retire", Map.of("issueDescription", "Hỏng")), 403);
        assertOk(admin(HttpMethod.POST, base + "/" + repairId + "/retire", Map.of("issueDescription", "Không sửa được")));
        assertOk(get200(base + "/summary"));
        assertOk(get200(base + "/conflicts"));

        Product second = createProduct(CategoryType.COSTUME, 1, "M");
        completeBooking(createBooking(second, newPhone(), TODAY, TODAY));
        long secondLog = findLog(second.getVariants().get(0).getSku() + "-0");
        assertOk(staff(HttpMethod.POST, base + "/" + secondLog + "/complete", Map.of("qualityNote", "Sạch")));
        assertStatus(staff(HttpMethod.POST, base + "/" + secondLog + "/complete", Map.of()), 400);
        assertThat(productItemRepository.findByItemCode(second.getVariants().get(0).getSku() + "-0").orElseThrow().getStatus().name()).isEqualTo("AVAILABLE");
    }

    private long findLog(String barcode) throws Exception {
        for (var row : get200("/api/admin/laundry-maintenance/queue").data()) {
            if (barcode.equals(row.path("barcode").asText())) {
                return row.path("id").asLong();
            }
        }
        throw new AssertionError("Không thấy " + barcode + " trong hàng đợi");
    }

    @Test
    void dashboardAndReports_reflectCompletedBooking() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 2, "M");
        String day = "startDate=" + TODAY + "&endDate=" + TODAY;
        var before = get200("/api/admin/reports/revenue-summary?" + day).data();
        completeBooking(createBooking(product, newPhone(), TODAY, TODAY.plusDays(1)));
        var after = get200("/api/admin/reports/revenue-summary?" + day).data();
        assertThat(after.path("totalNetRevenue").asLong() - before.path("totalNetRevenue").asLong()).isEqualTo(400000);
        // Cọc tiền mặt thu vào rồi hoàn lại nên két không đổi
        assertThat(after.path("cashTotal").asLong()).isEqualTo(before.path("cashTotal").asLong());
        assertThat(after.path("totalOrdersCompleted").asLong()).isGreaterThan(before.path("totalOrdersCompleted").asLong());
        assertOk(staff(HttpMethod.GET, "/api/admin/reports/revenue-summary?" + day, null));
        assertStatus(staff(HttpMethod.GET, "/api/admin/reports/revenue-summary?startDate=2026-01-01&endDate=" + TODAY, null), 403);
        assertStatus(staff(HttpMethod.GET, "/api/admin/reports/top-products?" + day, null), 403);

        assertThat(get200("/api/admin/reports/revenue-chart?startDate=" + TODAY.minusDays(6) + "&endDate=" + TODAY).data()).hasSize(7);
        assertThat(get200("/api/admin/reports/revenue-details?startDate=" + TODAY.minusYears(2) + "&endDate=" + TODAY).data()).hasSize(25);
        assertStatus(admin(HttpMethod.GET, "/api/admin/reports/revenue-chart?startDate=" + TODAY + "&endDate=" + TODAY.minusDays(1), null), 400);
        assertStatus(admin(HttpMethod.GET, "/api/admin/reports/revenue-chart?startDate=1900-01-01&endDate=" + TODAY, null), 400);
        assertStatus(admin(HttpMethod.GET, "/api/admin/reports/revenue-chart?startDate=abc", null), 400);
        assertStatus(admin(HttpMethod.GET, "/api/admin/reports/top-products?" + day + "&limit=0", null), 400);
        byte[] excel = mockMvc.perform(get("/api/admin/reports/revenue-export?" + day).with(user("a").roles("ADMIN")))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(excel, 0, 2)).isEqualTo("PK");

        boolean isRanked = false;
        for (var row : get200("/api/admin/reports/top-products?limit=100&" + day).data()) {
            if (row.path("productId").asLong() == product.getId()) {
                isRanked = true;
                assertThat(row.path("utilizationPercent").asDouble()).isEqualTo(50.0);
            }
        }
        assertThat(isRanked).isTrue();
        assertThat(get200("/api/admin/reports/warehouse-utilization?" + day).data()).isNotEmpty();
        assertOk(get200("/api/admin/reports/dead-stock?inactiveDays=1"));
    }

    @Test
    void actionQueue_listsTodayWork_andDailyTaskMarksOverdue() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 4, "M");
        Booking deliver = createBooking(product, newPhone(), TODAY, TODAY);
        assertOk(pay(deliver, "RENTAL_FEE", "CASH", 200000));
        assertOk(pay(deliver, "DEPOSIT", "CASH", 500000));
        var queue = get200("/api/admin/dashboard/action-queue?type=DELIVER_TODAY").data();
        assertThat(queue.toString()).contains(deliver.getBookingCode());
        for (var row : queue) {
            if (row.path("bookingId").asLong() == deliver.getId()) {
                assertThat(row.path("isRentalPaid").asBoolean()).isTrue();
            }
        }
        for (String type : List.of("RETURN_TODAY", "OVERDUE", "EXPIRING_HOLD")) {
            get200("/api/admin/dashboard/action-queue?type=" + type);
        }
        assertThat(get200("/api/admin/dashboard/summary").data().path("todayDeliverCount").asLong()).isPositive();

        Booking tomorrow = createBooking(product, newPhone(), TODAY.plusDays(1), TODAY.plusDays(1));
        assertOk(pay(tomorrow, "DEPOSIT", "CASH", 500000));
        Booking late = createBooking(product, newPhone(), TODAY, TODAY);
        late = bookingRepository.findById(late.getId()).orElseThrow();
        late.setStatus(BookingStatus.DELIVERED);
        late.setRentalEndDate(TODAY.minusDays(2));
        bookingRepository.save(late);
        dailyBookingTask.markOverdueBookings();
        assertThat(bookingRepository.findById(late.getId()).orElseThrow().getStatus()).isEqualTo(BookingStatus.OVERDUE);

        dailyBookingTask.sendReminders();
        long deadline = System.currentTimeMillis() + 5000;
        while (System.currentTimeMillis() < deadline && !hasReminder(tomorrow)) {
            Thread.sleep(50);
        }
        assertThat(hasReminder(tomorrow)).isTrue();
    }

    private boolean hasReminder(Booking booking) {
        return notificationLogRepository.findByBookingIdOrderBySentAtDesc(booking.getId()).stream()
                .anyMatch(log -> "PICKUP_REMINDER".equals(log.getTemplateType().name()));
    }

    @Test
    void fitting_fifthGuestInSlot_isRejectedUntilSomeoneCancels() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 1, "M");
        LocalDate date = TODAY.plusDays(5);
        String slotsUrl = "/api/public/fitting-appointments/available-slots?date=" + date;
        String slot = guest(HttpMethod.GET, slotsUrl, null).data().get(0).path("timeSlot").asText();
        assertThat(slot).isEqualTo("09:00 - 09:45");
        Response last = null;
        String phone = null;
        for (int i = 0; i < 4; i++) {
            phone = newPhone();
            last = guest(HttpMethod.POST, "/api/public/fitting-appointments", fitting(phone, date, slot, List.of(product.getId())));
            assertOk(last);
        }
        assertThat(guest(HttpMethod.GET, slotsUrl, null).data().get(0).path("available").asBoolean()).isFalse();
        Map<String, Object> fifth = fitting(newPhone(), date, slot, List.of());
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments", fifth), 409);
        Map<String, String> cancel = Map.of("appointmentCode", last.data().path("appointmentCode").asText(), "phone", phone);
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments/cancel",
                Map.of("appointmentCode", cancel.get("appointmentCode"), "phone", "0999999999")), 404);
        assertOk(guest(HttpMethod.POST, "/api/public/fitting-appointments/cancel", cancel));
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments/cancel", cancel), 400);
        Response created = guest(HttpMethod.POST, "/api/public/fitting-appointments", fifth);
        assertOk(created);
        String next = "10:00 - 10:45";
        assertOk(guest(HttpMethod.POST, "/api/public/fitting-appointments", fitting(phone, date, next, List.of())));
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments", fitting(phone, date, next, List.of())), 409);
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments", fitting(newPhone(), date, "03:00 - 03:45", List.of())), 400);
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments", fitting(newPhone(), TODAY.minusDays(1), slot, List.of())), 400);
        assertStatus(guest(HttpMethod.POST, "/api/public/fitting-appointments", fitting(newPhone(), date, next, List.of(99999999L))), 400);

        String url = "/api/admin/fitting-appointments";
        assertThat(staff(HttpMethod.GET, url + "?from=" + date + "&to=" + date, null).data()).hasSize(6);
        assertStatus(staff(HttpMethod.GET, url + "?from=" + date + "&to=" + date.minusDays(1), null), 400);
        String statusUrl = url + "/" + created.data().path("id").asLong() + "/status";
        assertStatus(staff(HttpMethod.PATCH, statusUrl, Map.of("status", "COMPLETED")), 400);
        assertOk(staff(HttpMethod.PATCH, statusUrl, Map.of("status", "ARRIVED")));
        assertOk(staff(HttpMethod.PATCH, statusUrl, Map.of("status", "COMPLETED")));
        assertStatus(staff(HttpMethod.PATCH, url + "/99999999/status", Map.of("status", "ARRIVED")), 404);
    }

    private static Map<String, Object> fitting(String phone, LocalDate date, String slot, List<Long> wishlist) {
        return Map.of("customerName", "Khách Thử Đồ", "customerPhone", phone, "customerEmail", "thu@example.com",
                "appointmentDate", date.toString(), "timeSlot", slot, "wishlistProductIds", wishlist);
    }
}
