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

import com.chickiestudio.booking.service.BulkExcelService;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.stream.IntStream;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

/** Đơn nhóm từ file Excel (BOK-008). */
class BulkBookingIntegrationTest extends IntegrationTest {

    private static final LocalDate START = LocalDate.now().plusDays(30);

    private MockMultipartFile excel(String[]... rows) throws Exception {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet();
            sheet.createRow(0).createCell(0).setCellValue("Họ tên");
            for (int i = 0; i < rows.length; i++) {
                Row row = sheet.createRow(i + 1);
                for (int j = 0; j < rows[i].length; j++) {
                    row.createCell(j).setCellValue(rows[i][j]);
                }
            }
            workbook.write(output);
            return new MockMultipartFile("file", "lop.xlsx", "application/octet-stream", output.toByteArray());
        }
    }

    private Response parse(MockMultipartFile file) throws Exception {
        return send(multipart("/api/admin/bookings/bulk-parse").file(file)
                .param("rentalStartDate", START.toString()).param("rentalEndDate", START.toString())
                .with(user("staff").roles("STAFF")), null);
    }

    private Map<String, Object> createBody(long variantId, int size) {
        List<Map<String, Object>> members = IntStream.range(0, size)
                .mapToObj(i -> Map.<String, Object>of("memberName", "Bạn " + i, "memberPhone", "0900000000", "variantId", variantId)).toList();
        return Map.of("groupName", "12A1", "customerName", "Lớp trưởng", "customerPhone", newPhone(),
                "rentalStartDate", START.toString(), "rentalEndDate", START.toString(), "members", members);
    }

    @Test
    void parseExcel_mixedRows_reportsEachProblem() throws Exception {
        Product gown = createProduct(CategoryType.COSTUME, 1, "S", "M");
        String code = gown.getProductCode();
        Response preview = parse(excel(
                new String[]{"An", "0901", code, "", "S"},
                new String[]{"Bình", "0902", code, "", "S"},
                new String[]{"Chi", "", code, "Trắng", "", "Nữ", "160", "50"},
                new String[]{"Dũng", "", code, "Đỏ", "M"},
                new String[]{"Em", "", "KHONG-CO", "", "M"}));
        assertOk(preview);
        var rows = preview.data().path("rows");
        assertThat(rows.get(0).path("available").asBoolean()).isTrue();
        assertThat(rows.get(1).path("error").asText()).contains("không đủ size S");
        assertThat(rows.get(2).path("size").asText()).isEqualTo("M");
        assertThat(rows.get(3).path("error").asText()).contains("không có size/màu");
        assertThat(rows.get(4).path("error").asText()).contains("KHONG-CO");
        assertThat(preview.data().path("canCreate").asBoolean()).isFalse();
        assertStatus(parse(excel()), 400);
        assertStatus(parse(new MockMultipartFile("file", "x.xlsx", "text/plain", "không phải excel".getBytes())), 400);
        assertStatus(parse(new MockMultipartFile("file", "x.xlsx", "text/plain", new byte[0])), 400);
    }

    @Test
    void createGroupBooking_fifteenMembers_appliesTenPercentAndAllowsSizeChange() throws Exception {
        Product gown = createProduct(CategoryType.COSTUME, 16, "S", "M");
        long variantS = gown.getVariants().get(0).getId();
        long variantM = gown.getVariants().get(1).getId();
        assertStatus(staff(HttpMethod.POST, "/api/admin/bookings/bulk-create", createBody(variantS, 9)), 400);
        assertStatus(staff(HttpMethod.POST, "/api/admin/bookings/bulk-create", createBody(variantS, 17)), 409);
        assertStatus(staff(HttpMethod.POST, "/api/admin/bookings/bulk-create", createBody(999999999L, 10)), 400);

        Map<String, Object> body = createBody(variantS, 15);
        Response check = staff(HttpMethod.POST, "/api/admin/bookings/bulk-check", Map.of("rentalStartDate", START.toString(),
                "rentalEndDate", START.toString(), "members", body.get("members")));
        assertThat(check.data().path("canCreate").asBoolean()).isTrue();
        assertThat(check.data().path("totalRental").asLong()).isEqualTo(2_700_000);

        Response created = staff(HttpMethod.POST, "/api/admin/bookings/bulk-create", body);
        assertOk(created);
        assertThat(created.data().path("bookingCode").asText()).startsWith("BK-GRP-");
        assertThat(created.data().path("totalRentalPrice").asLong()).isEqualTo(2_700_000);
        long id = created.data().path("id").asLong();
        long itemId = created.data().path("items").get(0).path("id").asLong();
        String url = "/api/admin/bookings/" + id + "/items/" + itemId + "/variant";
        assertOk(staff(HttpMethod.PATCH, url, Map.of("variantId", variantM, "reason", "Chật vai")));
        assertStatus(staff(HttpMethod.PATCH, url, Map.of("variantId", variantM, "reason", "Trùng size")), 400);
        Product other = createProduct(CategoryType.COSTUME, 1, "S");
        assertStatus(staff(HttpMethod.PATCH, url, Map.of("variantId", other.getVariants().get(0).getId(), "reason", "Khác mẫu")), 400);

        byte[] packing = mockMvc.perform(get("/api/admin/bookings/" + id + "/packing-list").with(user("staff").roles("STAFF")))
                .andReturn().getResponse().getContentAsByteArray();
        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(packing))) {
            assertThat(workbook.getSheetAt(0).getLastRowNum()).isEqualTo(20);
        }
        Booking booking = bookingRepository.findById(id).orElseThrow();
        assertThat(booking.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        assertOk(changeStatus(booking, "CANCELLED"));
        assertStatus(staff(HttpMethod.PATCH, url, Map.of("variantId", variantS, "reason", "Đơn đã hủy")), 400);
    }

    @Test
    void template_canBeParsedBack() throws Exception {
        byte[] template = mockMvc.perform(get("/api/admin/bookings/bulk-template").with(user("staff").roles("STAFF")))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new BulkExcelService().parse(new MockMultipartFile("file", template))).hasSize(1);
    }
}
