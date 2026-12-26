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

/** Combo, phụ kiện, mã giảm giá và chống đặt trùng khi nhiều khách đặt cùng lúc. */
class BookingFlowIntegrationTest extends IntegrationTest {

    private static final LocalDate START = LocalDate.now().plusDays(20);

    private Map<String, Object> comboBody(long comboId, List<Long> variantIds, String phone) {
        return Map.of("comboId", comboId, "variantIds", variantIds, "customerName", "Khách Combo", "customerPhone", phone,
                "rentalStartDate", START.toString(), "rentalEndDate", START.plusDays(1).toString());
    }

    @Test
    void createBooking_concurrentRequestsForLastItem_onlyOneSucceeds() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 1, "M");
        List<java.util.concurrent.Callable<Integer>> tasks = java.util.stream.IntStream.range(0, 6)
                .<java.util.concurrent.Callable<Integer>>mapToObj(i -> () -> guest(HttpMethod.POST, "/api/public/bookings",
                        bookingRequest(product, newPhone(), START, START.plusDays(1))).status())
                .toList();
        var executor = java.util.concurrent.Executors.newFixedThreadPool(6);
        long created = 0;
        for (var future : executor.invokeAll(tasks)) {
            created += future.get() == 201 ? 1 : 0;
        }
        executor.shutdown();
        assertThat(created).isEqualTo(1);
    }

    @Test
    void createBooking_withAccessoryAndCoupon_pricesEveryLineAndReleasesCouponOnCancel() throws Exception {
        Product dress = createProduct(CategoryType.COSTUME, 2, "M");
        Product bag = createProduct(CategoryType.ACCESSORY, 1, "FREE");
        assertOk(admin(HttpMethod.PUT, "/api/admin/products/" + dress.getId() + "/accessories", Map.of("accessoryIds", List.of(bag.getId()))));
        Response recommended = guest(HttpMethod.GET, "/api/public/products/" + dress.getId()
                + "/recommended-accessories?startDate=" + START + "&endDate=" + START, null);
        assertThat(recommended.data()).hasSize(1);
        assertThat(recommended.data().get(0).path("available").asBoolean()).isTrue();

        String code = "SALE" + next();
        assertOk(admin(HttpMethod.POST, "/api/admin/coupons", Map.of("code", code, "discountType", "PERCENTAGE", "discountValue", 10,
                "usageLimit", 1, "startDate", LocalDate.now().minusDays(1) + "T00:00:00", "endDate", LocalDate.now().plusDays(9) + "T00:00:00")));
        String phone = newPhone();
        assertThat(guest(HttpMethod.POST, "/api/public/coupons/apply", Map.of("code", code, "orderAmount", 800000, "customerPhone", phone))
                .data().path("discountAmount").asLong()).isEqualTo(80000);

        Map<String, Object> body = bookingRequest(dress, phone, START, START.plusDays(1));
        body.put("accessoryProductIds", List.of(bag.getId()));
        body.put("couponCode", code);
        Response created = guest(HttpMethod.POST, "/api/public/bookings", body);
        assertOk(created);
        // 2 món x 200.000 x 2 ngày = 800.000, giảm 10%
        assertThat(created.data().path("totalRentalPrice").asLong()).isEqualTo(720000);
        assertThat(created.data().path("items")).hasSize(2);

        Map<String, Object> second = bookingRequest(dress, newPhone(), START, START.plusDays(1));
        second.put("couponCode", code);
        assertThat(guest(HttpMethod.POST, "/api/public/bookings", second).status()).isBetween(400, 409);
        Booking booking = bookingRepository.findByBookingCode(created.data().path("bookingCode").asText()).orElseThrow();
        assertOk(changeStatus(booking, "CANCELLED"));
        assertOk(guest(HttpMethod.POST, "/api/public/bookings", second));

        assertThat(admin(HttpMethod.GET, "/api/admin/coupons", null).data()).isNotEmpty();
    }

    @Test
    void recommendedAccessories_withoutLinks_fallsBackToActiveAccessories() throws Exception {
        Product camera = createProduct(CategoryType.CAMERA, 1, "STD");
        Product strap = createProduct(CategoryType.ACCESSORY, 1, "FREE");
        assertThat(guest(HttpMethod.GET, "/api/public/products/" + camera.getId() + "/recommended-accessories", null).data()).isNotEmpty();
        assertThat(guest(HttpMethod.GET, "/api/public/products/" + strap.getId() + "/recommended-accessories", null).data()).isEmpty();
        assertThat(admin(HttpMethod.GET, "/api/admin/products/" + camera.getId() + "/accessories", null).data()).isEmpty();
        assertStatus(admin(HttpMethod.PUT, "/api/admin/products/" + strap.getId() + "/accessories",
                Map.of("accessoryIds", List.of(camera.getId()))), 400);
    }

    @Test
    void comboBooking_missingOneItem_holdsNothing() throws Exception {
        Product dress = createProduct(CategoryType.COSTUME, 2, "S", "M");
        Product camera = createProduct(CategoryType.CAMERA, 1, "STD");
        Map<String, Object> combo = new java.util.HashMap<>(Map.of("name", "Combo Đà Lạt " + next(), "rentalPrice", 300000,
                "depositPrice", 700000, "productIds", List.of(dress.getId(), camera.getId())));
        Response created = admin(HttpMethod.POST, "/api/admin/combos", combo);
        assertOk(created);
        long comboId = created.data().path("id").asLong();
        assertThat(created.data().path("savings").asLong()).isEqualTo(100000);
        assertStatus(admin(HttpMethod.POST, "/api/admin/combos", combo), 409);
        assertStatus(staff(HttpMethod.POST, "/api/admin/combos", combo), 403);
        assertStatus(admin(HttpMethod.POST, "/api/admin/combos", Map.of("name", "Một món", "rentalPrice", 1, "depositPrice", 1,
                "productIds", List.of(dress.getId(), dress.getId()))), 400);

        long dressM = dress.getVariants().get(1).getId();
        long cameraVariant = camera.getVariants().get(0).getId();
        assertStatus(guest(HttpMethod.POST, "/api/public/bookings/combo", comboBody(comboId, List.of(dressM), newPhone())), 400);
        Response booked = guest(HttpMethod.POST, "/api/public/bookings/combo", comboBody(comboId, List.of(dressM, cameraVariant), newPhone()));
        assertOk(booked);
        assertThat(booked.data().path("totalRentalPrice").asLong()).isEqualTo(600000);
        assertThat(booked.data().path("totalDepositPrice").asLong()).isEqualTo(700000);

        // Máy ảnh đã hết: cả combo thất bại và váy vẫn còn nguyên để đặt lẻ
        assertStatus(guest(HttpMethod.POST, "/api/public/bookings/combo", comboBody(comboId, List.of(dressM, cameraVariant), newPhone())), 409);
        Map<String, Object> single = bookingRequest(dress, newPhone(), START, START.plusDays(1));
        single.put("variantId", dressM);
        assertOk(guest(HttpMethod.POST, "/api/public/bookings", single));

        String slug = created.data().path("slug").asText();
        assertOk(guest(HttpMethod.GET, "/api/public/combos/" + slug, null));
        assertOk(guest(HttpMethod.GET, "/api/public/combos/" + comboId, null));
        assertThat(guest(HttpMethod.GET, "/api/public/combos", null).data()).isNotEmpty();
        combo.put("isActive", false);
        assertOk(admin(HttpMethod.PUT, "/api/admin/combos/" + comboId, combo));
        assertStatus(guest(HttpMethod.GET, "/api/public/combos/" + slug, null), 404);
        assertThat(staff(HttpMethod.GET, "/api/admin/combos", null).data()).isNotEmpty();
        assertOk(admin(HttpMethod.DELETE, "/api/admin/combos/" + comboId, null));
        assertStatus(admin(HttpMethod.DELETE, "/api/admin/combos/" + comboId, null), 404);
    }

    @Test
    void studentDiscount_revokedByStaff_restoresFullPrice() throws Exception {
        Product dress = createProduct(CategoryType.COSTUME, 1, "M");
        Map<String, Object> body = bookingRequest(dress, newPhone(), START, START);
        body.put("studentDiscount", true);
        assertStatus(guest(HttpMethod.POST, "/api/public/bookings", body), 400);
        body.put("studentCardImageUrl", "/uploads/images/the.png");
        Response created = guest(HttpMethod.POST, "/api/public/bookings", body);
        assertOk(created);
        assertThat(created.data().path("totalRentalPrice").asLong()).isEqualTo(180000);
        assertThat(created.data().hasNonNull("studentCardImageUrl")).isFalse();
        long id = bookingRepository.findByBookingCode(created.data().path("bookingCode").asText()).orElseThrow().getId();
        Response revoked = staff(HttpMethod.POST, "/api/admin/bookings/" + id + "/revoke-student-discount", null);
        assertOk(revoked);
        assertThat(revoked.data().path("totalRentalPrice").asLong()).isEqualTo(200000);
        assertThat(revoked.data().path("status").asText()).isEqualTo(BookingStatus.PENDING.name());
    }
}
