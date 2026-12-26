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

import org.springframework.mock.web.MockMultipartFile;

import java.util.Base64;
import java.util.HashMap;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

/** Blog, lookbook, đánh giá và banner. */
class ContentIntegrationTest extends IntegrationTest {

    @Test
    void post_draftIsHiddenUntilPublished() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 1, "M");
        Map<String, Object> body = new HashMap<>(Map.of("title", "Mẹo chọn áo dài " + next(), "thumbnailUrl", "/a.jpg", "summary", "Tóm tắt",
                "content", "## Nội dung", "status", "DRAFT", "productIds", List.of(product.getId())));
        Response created = staff(HttpMethod.POST, "/api/admin/posts", body);
        assertOk(created);
        long id = created.data().path("post").path("id").asLong();
        String slug = created.data().path("post").path("slug").asText();
        assertStatus(guest(HttpMethod.GET, "/api/public/posts/" + slug, null), 404);
        assertStatus(staff(HttpMethod.POST, "/api/admin/posts", body), 409);
        body.put("status", "PUBLISHED");
        assertOk(staff(HttpMethod.PUT, "/api/admin/posts/" + id, body));
        assertThat(guest(HttpMethod.GET, "/api/public/posts/" + slug, null).data().path("products")).hasSize(1);
        assertThat(guest(HttpMethod.GET, "/api/public/posts", null).data().path("content").toString()).contains(slug);
        assertThat(staff(HttpMethod.GET, "/api/admin/posts/" + id, null).data().path("post").path("viewsCount").asInt()).isEqualTo(1);
        assertThat(staff(HttpMethod.GET, "/api/admin/posts?status=PUBLISHED&search=áo dài", null).data().path("content")).isNotEmpty();
        body.put("productIds", List.of(99999999L));
        assertStatus(staff(HttpMethod.PUT, "/api/admin/posts/" + id, body), 400);
        body.put("productIds", List.of(1, 2, 3, 4, 5, 6, 7));
        assertStatus(staff(HttpMethod.PUT, "/api/admin/posts/" + id, body), 400);
        assertOk(staff(HttpMethod.DELETE, "/api/admin/posts/" + id, null));
        assertStatus(staff(HttpMethod.GET, "/api/admin/posts/" + id, null), 404);
    }

    @Test
    void lookbook_hotspotsResolveToProducts() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 1, "M");
        Map<String, Object> body = new HashMap<>(Map.of("title", "Thu Vàng " + next(), "coverImageUrl", "/a.jpg", "season", "AUTUMN"));
        Response created = staff(HttpMethod.POST, "/api/admin/lookbooks", body);
        assertOk(created);
        String url = "/api/admin/lookbooks/" + created.data().path("id").asLong();
        String slug = created.data().path("slug").asText();
        Map<String, Object> item = Map.of("imageUrl", "/b.jpg", "caption", "Bìa",
                "hotspots", List.of(Map.of("x", 45.2, "y", 60.1, "productId", product.getId())));
        Response added = staff(HttpMethod.POST, url + "/items", item);
        assertOk(added);
        long itemId = added.data().path("items").get(0).path("id").asLong();
        assertThat(itemId).isPositive();
        var hotspot = guest(HttpMethod.GET, "/api/public/lookbooks/" + slug, null).data().path("items").get(0).path("hotspots").get(0);
        assertThat(hotspot.path("productSlug").asText()).isEqualTo(product.getSlug());
        assertThat(hotspot.path("x").asDouble()).isEqualTo(45.2);
        assertStatus(staff(HttpMethod.POST, url + "/items", Map.of("imageUrl", "/b.jpg",
                "hotspots", List.of(Map.of("x", 145, "y", 1, "productId", product.getId())))), 400);
        assertStatus(staff(HttpMethod.POST, url + "/items", Map.of("imageUrl", "/b.jpg",
                "hotspots", List.of(Map.of("x", 5, "y", 1, "productId", 99999999)))), 400);
        assertOk(staff(HttpMethod.PUT, url + "/items/" + itemId, Map.of("imageUrl", "/c.jpg", "sortOrder", 3)));
        assertThat(guest(HttpMethod.GET, "/api/public/lookbooks", null).data().toString()).contains(slug);
        assertOk(staff(HttpMethod.DELETE, url + "/items/" + itemId, null));
        assertStatus(staff(HttpMethod.DELETE, url + "/items/" + itemId, null), 404);
        body.put("isActive", false);
        assertOk(staff(HttpMethod.PUT, url, body));
        assertStatus(guest(HttpMethod.GET, "/api/public/lookbooks/" + slug, null), 404);
        assertOk(staff(HttpMethod.GET, url, null));
        assertOk(staff(HttpMethod.GET, "/api/admin/lookbooks", null));
        assertOk(staff(HttpMethod.DELETE, url, null));
    }

    @Test
    void review_onlyAfterCompletion_onlyOnce_onlyWhenApproved() throws Exception {
        Product product = createProduct(CategoryType.COSTUME, 1, "M");
        Booking booking = createBooking(product, newPhone(), LocalDate.now(), LocalDate.now());
        Map<String, Object> body = new HashMap<>(Map.of("bookingCode", booking.getBookingCode(), "phone", booking.getCustomerPhone(),
                "rating", 4, "comment", "Váy đẹp, nhân viên nhiệt tình", "images", List.of("/uploads/images/a.jpg")));
        assertStatus(guest(HttpMethod.POST, "/api/public/reviews", body), 400);
        completeBooking(booking);
        body.put("productId", 99999999);
        assertStatus(guest(HttpMethod.POST, "/api/public/reviews", body), 400);
        body.remove("productId");
        Response created = guest(HttpMethod.POST, "/api/public/reviews", body);
        assertOk(created);
        assertStatus(guest(HttpMethod.POST, "/api/public/reviews", body), 409);
        String publicUrl = "/api/public/products/" + product.getId() + "/reviews";
        assertThat(guest(HttpMethod.GET, publicUrl, null).data().path("totalReviews").asInt()).isZero();
        assertThat(staff(HttpMethod.GET, "/api/admin/reviews?status=PENDING_APPROVAL", null).data().path("content")).isNotEmpty();
        String url = "/api/admin/reviews/" + created.data().path("id").asLong() + "/status";
        assertStatus(staff(HttpMethod.PATCH, url, Map.of("status", "REJECTED")), 400);
        assertOk(staff(HttpMethod.PATCH, url, Map.of("status", "REJECTED", "rejectReason", "Spam")));
        assertOk(staff(HttpMethod.PATCH, url, Map.of("status", "APPROVED", "adminReply", "Cảm ơn bạn", "isPinned", true)));
        Response reviews = guest(HttpMethod.GET, publicUrl, null);
        assertThat(reviews.data().path("averageRating").asDouble()).isEqualTo(4.0);
        assertThat(reviews.body().toString()).doesNotContain(booking.getCustomerPhone(), booking.getBookingCode());
        assertThat(guest(HttpMethod.GET, "/api/public/home/featured", null).data().path("testimonials").toString()).contains("Váy đẹp");
        assertStatus(staff(HttpMethod.PATCH, "/api/admin/reviews/99999999/status", Map.of("status", "APPROVED")), 404);
    }

    @Test
    void banner_outsideSchedule_isNotPublic() throws Exception {
        String title = "Khai trương " + next();
        Map<String, Object> body = new HashMap<>(Map.of("title", title, "desktopImageUrl", "/a.jpg", "ctaLink", "/products"));
        Response created = admin(HttpMethod.POST, "/api/admin/banners", body);
        assertOk(created);
        assertThat(guest(HttpMethod.GET, "/api/public/home/banners", null).data().toString()).contains(title);
        assertThat(guest(HttpMethod.GET, "/api/public/home/featured", null).data().path("heroBanners").toString()).contains(title);
        String url = "/api/admin/banners/" + created.data().path("id").asLong();
        body.put("startDate", LocalDate.now().plusDays(2) + "T00:00:00");
        assertOk(admin(HttpMethod.PUT, url, body));
        assertThat(guest(HttpMethod.GET, "/api/public/home/banners", null).data().toString()).doesNotContain(title);
        body.put("endDate", LocalDate.now() + "T00:00:00");
        assertStatus(admin(HttpMethod.PUT, url, body), 400);
        assertStatus(admin(HttpMethod.POST, "/api/admin/banners", Map.of("title", "x", "desktopImageUrl", "/a", "ctaLink", "javascript:alert(1)")), 400);
        assertStatus(staff(HttpMethod.GET, "/api/admin/banners", null), 403);
        assertThat(admin(HttpMethod.GET, "/api/admin/banners", null).data()).isNotEmpty();
        assertOk(admin(HttpMethod.DELETE, url, null));
        assertStatus(admin(HttpMethod.DELETE, url, null), 404);
    }

    @Test
    void publicUpload_acceptsOnlyRealImages() throws Exception {
        byte[] png = Base64.getDecoder().decode(PNG_DATA_URL.substring(PNG_DATA_URL.indexOf(',') + 1));
        assertOk(send(multipart("/api/public/uploads/images").file(new MockMultipartFile("file", "the.png", "image/png", png)), null));
        assertStatus(send(multipart("/api/public/uploads/images")
                .file(new MockMultipartFile("file", "the.png", "image/png", "<html>".getBytes())), null), 400);
        assertStatus(send(multipart("/api/public/uploads/images"), null), 400);
    }
}
