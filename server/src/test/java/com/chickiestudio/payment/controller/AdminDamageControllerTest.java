package com.chickiestudio.payment.controller;

import com.chickiestudio.auth.security.JwtAuthenticationFilter;
import com.chickiestudio.auth.security.JwtTokenProvider;
import com.chickiestudio.auth.security.SecurityConfig;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.GlobalExceptionHandler;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.payment.dto.AssessDamageRequest;
import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.dto.DamageSummaryResponse;
import com.chickiestudio.payment.dto.LateFeeCalculationResponse;
import com.chickiestudio.payment.dto.VoidDamageRequest;
import com.chickiestudio.payment.entity.DamageStatus;
import com.chickiestudio.payment.entity.DamageType;
import com.chickiestudio.payment.service.DamageAssessmentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminDamageController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class, GlobalExceptionHandler.class})
class AdminDamageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DamageAssessmentService damageAssessmentService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    private final DamageResponse sampleResponse = DamageResponse.builder()
            .id(1L)
            .damageCode("DMG-20261103-0001")
            .bookingId(100L)
            .bookingCode("BK20261101-001")
            .bookingItemId(200L)
            .itemCode("CK-DR-001-01")
            .productName("Đầm Dạ Hội Ren Đỏ")
            .variantSize("M")
            .variantColor("Đỏ rượu")
            .damageType(DamageType.STAIN_HEAVY)
            .feeAmount(new BigDecimal("150000.00"))
            .description("Vết ố rượu vang lớn")
            .evidenceImageUrl("https://cdn.chickiestudio.com/evidence/stain1.jpg")
            .status(DamageStatus.ACTIVE)
            .createdBy("staff_thao")
            .createdAt(LocalDateTime.now())
            .build();

    @Test
    @WithMockUser(roles = "STAFF", username = "staff_thao")
    @DisplayName("POST /api/admin/damages/assess: STAFF ghi nhận biên bản thành công (201 Created)")
    void assessDamage_Success_AsStaff() throws Exception {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(200L)
                .damageType(DamageType.STAIN_HEAVY)
                .feeAmount(new BigDecimal("150000.00"))
                .description("Vết ố rượu vang lớn")
                .evidenceImageUrl("https://cdn.chickiestudio.com/evidence/stain1.jpg")
                .build();

        when(damageAssessmentService.assessDamage(any(AssessDamageRequest.class), eq("staff_thao")))
                .thenReturn(sampleResponse);

        mockMvc.perform(post("/api/admin/damages/assess")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.id").value(1L))
                .andExpect(jsonPath("$.data.damageCode").value("DMG-20261103-0001"))
                .andExpect(jsonPath("$.data.feeAmount").value(150000.00));
    }

    @Test
    @WithMockUser(roles = "STAFF")
    @DisplayName("POST /api/admin/damages/assess: Báo lỗi validation 400 khi thiếu trường bắt buộc")
    void assessDamage_ValidationError_WhenMissingFields() throws Exception {
        AssessDamageRequest invalidRequest = AssessDamageRequest.builder()
                .bookingId(null)
                .damageType(null)
                .feeAmount(new BigDecimal("-50000.00"))
                .build();

        mockMvc.perform(post("/api/admin/damages/assess")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));
    }

    @Test
    @WithMockUser(roles = "STAFF")
    @DisplayName("POST /api/admin/damages/assess: Báo lỗi 400 nếu service ném BadRequestException")
    void assessDamage_BadRequest_FromService() throws Exception {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .damageType(DamageType.STAIN_HEAVY)
                .feeAmount(new BigDecimal("100000.00"))
                .build();

        when(damageAssessmentService.assessDamage(any(AssessDamageRequest.class), any()))
                .thenThrow(new BadRequestException("Khoản bồi thường hư hỏng vật lý từ 100.000 đ trở lên bắt buộc phải có ảnh"));

        mockMvc.perform(post("/api/admin/damages/assess")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Khoản bồi thường hư hỏng vật lý từ 100.000 đ trở lên bắt buộc phải có ảnh"));
    }

    @Test
    @WithMockUser(roles = "STAFF")
    @DisplayName("GET /api/admin/damages/booking/{bookingId}: STAFF lấy danh sách phụ phí thành công (200 OK)")
    void getDamagesByBooking_Success_AsStaff() throws Exception {
        when(damageAssessmentService.getDamagesByBooking(100L))
                .thenReturn(List.of(sampleResponse));

        mockMvc.perform(get("/api/admin/damages/booking/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].damageCode").value("DMG-20261103-0001"));
    }

    @Test
    @WithMockUser(roles = "STAFF")
    @DisplayName("GET /api/admin/damages/calculate-late-fee/{bookingId}: Gợi ý phí trễ hạn thành công (200 OK)")
    void calculateLateFee_Success_AsStaff() throws Exception {
        LateFeeCalculationResponse response = LateFeeCalculationResponse.builder()
                .bookingId(100L)
                .bookingCode("BK20261101-001")
                .rentalStartDate(LocalDate.of(2026, 11, 1))
                .rentalEndDate(LocalDate.of(2026, 11, 2))
                .daysLate(2)
                .dailyRentalRate(new BigDecimal("300000.00"))
                .suggestedLateFee(new BigDecimal("300000.00"))
                .eligibleForGracePeriod(false)
                .explanation("Trễ 2 ngày")
                .build();

        when(damageAssessmentService.calculateLateFee(eq(100L), any()))
                .thenReturn(response);

        mockMvc.perform(get("/api/admin/damages/calculate-late-fee/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.daysLate").value(2))
                .andExpect(jsonPath("$.data.suggestedLateFee").value(300000.00));
    }

    @Test
    @WithMockUser(roles = "ADMIN", username = "admin_chickie")
    @DisplayName("POST /api/admin/damages/{id}/void: ADMIN hủy biên bản thành công (200 OK)")
    void voidDamage_Success_AsAdmin() throws Exception {
        VoidDamageRequest request = VoidDamageRequest.builder()
                .reason("Nhân viên kiểm nhầm mã váy của khách khác")
                .build();

        DamageResponse voidedResponse = DamageResponse.builder()
                .id(1L)
                .damageCode("DMG-20261103-0001")
                .status(DamageStatus.VOID)
                .voidReason("Nhân viên kiểm nhầm mã váy của khách khác")
                .voidedBy("admin_chickie")
                .build();

        when(damageAssessmentService.voidDamage(eq(1L), any(VoidDamageRequest.class), eq("admin_chickie")))
                .thenReturn(voidedResponse);

        mockMvc.perform(post("/api/admin/damages/1/void")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.status").value("VOID"))
                .andExpect(jsonPath("$.data.voidReason").value("Nhân viên kiểm nhầm mã váy của khách khác"));
    }

    @Test
    @WithMockUser(roles = "STAFF", username = "staff_thao")
    @DisplayName("POST /api/admin/damages/{id}/void: STAFF bị từ chối truy cập (403 Forbidden)")
    void voidDamage_Forbidden_AsStaff() throws Exception {
        VoidDamageRequest request = VoidDamageRequest.builder()
                .reason("Nhân viên kiểm nhầm mã váy")
                .build();

        mockMvc.perform(post("/api/admin/damages/1/void")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "STAFF")
    @DisplayName("GET /api/admin/damages/summary/{bookingId}: STAFF lấy tổng hợp phụ phí thành công (200 OK)")
    void getDamageSummary_Success_AsStaff() throws Exception {
        DamageSummaryResponse summary = DamageSummaryResponse.builder()
                .bookingId(100L)
                .bookingCode("BK20261101-001")
                .totalActiveDamages(new BigDecimal("150000.00"))
                .totalDamagesCount(1)
                .damages(List.of(sampleResponse))
                .build();

        when(damageAssessmentService.getDamageSummary(100L)).thenReturn(summary);

        mockMvc.perform(get("/api/admin/damages/summary/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.totalActiveDamages").value(150000.00))
                .andExpect(jsonPath("$.data.totalDamagesCount").value(1));
    }
}
