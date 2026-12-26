package com.chickiestudio.support;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.category.entity.Category;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.category.repository.CategoryRepository;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductImage;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductItemRepository;
import com.chickiestudio.product.repository.ProductRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

/** Test tích hợp qua HTTP với toàn bộ ứng dụng và cơ sở dữ liệu H2; các lớp con dùng chung một context. */
@SpringBootTest(properties = {
        "chickie.payment.vnpay.tmn-code=TESTCODE",
        "chickie.payment.vnpay.hash-secret=test-only-hash-key",
        "chickie.upload.dir=target/test-uploads",
        "spring.datasource.url=jdbc:h2:mem:integration;DB_CLOSE_DELAY=-1;MODE=MySQL"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest {

    protected static final String PNG_DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    private static final AtomicLong SEQUENCE = new AtomicLong(System.nanoTime() % 1_000_000);

    @Autowired
    protected MockMvc mockMvc;
    @Autowired
    protected ObjectMapper objectMapper;
    @Autowired
    protected ProductRepository productRepository;
    @Autowired
    protected ProductItemRepository productItemRepository;
    @Autowired
    protected CategoryRepository categoryRepository;
    @Autowired
    protected BookingRepository bookingRepository;

    protected record Response(int status, JsonNode body) {
        public JsonNode data() {
            return body.path("data");
        }

        public String message() {
            return body.path("message").asText();
        }
    }

    protected static long next() {
        return SEQUENCE.incrementAndGet();
    }

    protected static String newPhone() {
        return String.format("09%08d", next() % 100_000_000);
    }

    protected Response admin(HttpMethod method, String url, Object body) throws Exception {
        return send(request(method, url).with(user("admin").roles("ADMIN")), body);
    }

    protected Response staff(HttpMethod method, String url, Object body) throws Exception {
        return send(request(method, url).with(user("staff").roles("STAFF")), body);
    }

    protected Response guest(HttpMethod method, String url, Object body) throws Exception {
        return send(request(method, url), body);
    }

    protected Response send(MockHttpServletRequestBuilder builder, Object body) throws Exception {
        if (body != null) {
            builder.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        MvcResult result = mockMvc.perform(builder).andReturn();
        String content = result.getResponse().getContentAsString(StandardCharsets.UTF_8);
        return new Response(result.getResponse().getStatus(), objectMapper.readTree(content.isEmpty() ? "{}" : content));
    }

    protected static void assertOk(Response response) {
        assertThat(response.status()).as(response.body().toString()).isBetween(200, 201);
    }

    protected static void assertStatus(Response response, int status) {
        assertThat(response.status()).as(response.body().toString()).isEqualTo(status);
    }

    protected Category createCategory(CategoryType type) {
        long id = next();
        return categoryRepository.save(Category.builder().name("Danh mục " + id).slug("danh-muc-" + id).type(type).build());
    }

    /** Sản phẩm giá thuê 200.000đ/ngày, cọc 500.000đ, mỗi size có {@code itemsPerSize} món. */
    protected Product createProduct(CategoryType type, int itemsPerSize, String... sizes) {
        long id = next();
        Product product = Product.builder()
                .category(createCategory(type)).productCode("P" + id).name("Sản phẩm " + id).slug("san-pham-" + id)
                .rentalPrice(new BigDecimal("200000")).depositPrice(new BigDecimal("500000")).status(ProductStatus.ACTIVE).build();
        product.addImage(ProductImage.builder().imageUrl("/uploads/images/a.jpg").isThumbnail(true).displayOrder(0).build());
        for (String size : sizes) {
            product.addVariant(ProductVariant.builder().size(size).color("Trắng").sku("P" + id + "-" + size).build());
        }
        Product saved = productRepository.save(product);
        for (ProductVariant variant : saved.getVariants()) {
            for (int i = 0; i < itemsPerSize; i++) {
                productItemRepository.save(ProductItem.builder().variant(variant).itemCode(variant.getSku() + "-" + i)
                        .status(ProductItemStatus.AVAILABLE).rentalCount(0).build());
            }
        }
        return saved;
    }

    protected static Map<String, Object> bookingRequest(Product product, String phone, LocalDate start, LocalDate end) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("variantId", product.getVariants().get(0).getId());
        body.put("productId", product.getId());
        body.put("customerName", "Khách Thử");
        body.put("customerPhone", phone);
        body.put("customerEmail", "khach@example.com");
        body.put("deliveryMethod", "PICKUP_STORE");
        body.put("rentalStartDate", start.toString());
        body.put("rentalEndDate", end.toString());
        return body;
    }

    protected Booking createBooking(Product product, String phone, LocalDate start, LocalDate end) throws Exception {
        Response response = guest(HttpMethod.POST, "/api/public/bookings", bookingRequest(product, phone, start, end));
        assertOk(response);
        return bookingRepository.findByBookingCode(response.data().path("bookingCode").asText()).orElseThrow();
    }

    protected Response pay(Booking booking, String type, String method, long amount) throws Exception {
        return staff(HttpMethod.POST, "/api/admin/payments/collect", Map.of(
                "bookingId", booking.getId(), "transactionType", type, "paymentMethod", method, "amount", amount));
    }

    protected Response changeStatus(Booking booking, String status) throws Exception {
        return staff(HttpMethod.PATCH, "/api/admin/bookings/" + booking.getId() + "/status", Map.of("status", status, "note", "test"));
    }

    /** Đưa đơn qua đủ các bước tới COMPLETED: cọc, giao, trả, hoàn cọc. */
    protected void completeBooking(Booking booking) throws Exception {
        assertOk(pay(booking, "RENTAL_FEE", "BANK_TRANSFER", booking.getTotalRentalPrice().longValue()));
        assertOk(pay(booking, "DEPOSIT", "CASH", booking.getTotalDepositPrice().longValue()));
        Map<String, Object> handover = Map.of("evidenceImages", List.of("/uploads/images/a.jpg"), "signatureDataUrl", PNG_DATA_URL);
        assertOk(staff(HttpMethod.POST, "/api/admin/bookings/" + booking.getId() + "/handover", handover));
        assertOk(staff(HttpMethod.POST, "/api/admin/bookings/" + booking.getId() + "/return-handover", handover));
        assertOk(staff(HttpMethod.POST, "/api/admin/payments/refund", Map.of(
                "bookingId", booking.getId(), "refundAmount", booking.getTotalDepositPrice(), "paymentMethod", "CASH")));
    }
}
