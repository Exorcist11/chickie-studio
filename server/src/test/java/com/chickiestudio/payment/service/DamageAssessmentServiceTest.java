package com.chickiestudio.payment.service;

import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.entity.Product;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.ParameterizedTest;
import com.chickiestudio.laundry.service.LaundryMaintenanceService;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.notification.service.EmailNotificationService;
import com.chickiestudio.payment.dto.AssessDamageRequest;
import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.dto.DamageSummaryResponse;
import com.chickiestudio.payment.dto.LateFeeCalculationResponse;
import com.chickiestudio.payment.dto.VoidDamageRequest;
import com.chickiestudio.payment.entity.BookingDamage;
import com.chickiestudio.payment.entity.DamageStatus;
import com.chickiestudio.payment.entity.DamageType;
import com.chickiestudio.payment.mapper.DamageMapper;
import com.chickiestudio.payment.repository.BookingDamageRepository;
import com.chickiestudio.payment.service.impl.DamageAssessmentServiceImpl;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.repository.ProductItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DamageAssessmentServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private BookingItemRepository bookingItemRepository;

    @Mock
    private BookingDamageRepository bookingDamageRepository;

    @Mock
    private ProductItemRepository productItemRepository;

    @Mock
    private EmailNotificationService emailNotificationService;

    @Mock
    private DamageMapper damageMapper;

    @Mock
    private LaundryMaintenanceService laundryService;

    @InjectMocks
    private DamageAssessmentServiceImpl damageAssessmentService;

    private Booking sampleBooking;
    private BookingItem sampleItem;
    private ProductItem sampleProductItem;

    @BeforeEach
    void setUp() {
        sampleBooking = Booking.builder()
                .id(100L)
                .bookingCode("BK20261101-001")
                .customerName("Trần Thị B")
                .customerPhone("0912345678")
                .rentalStartDate(LocalDate.of(2026, 11, 1))
                .rentalEndDate(LocalDate.of(2026, 11, 2))
                .totalRentalPrice(new BigDecimal("600000.00"))
                .totalDepositPrice(new BigDecimal("1000000.00"))
                .status(BookingStatus.RETURNED)
                .build();

        sampleProductItem = ProductItem.builder()
                .id(50L)
                .itemCode("CK-DR-001-01")
                .status(ProductItemStatus.RENTED)
                .build();

        sampleItem = BookingItem.builder()
                .id(200L)
                .booking(sampleBooking)
                .productItem(sampleProductItem)
                .rentalStartDate(LocalDate.of(2026, 11, 1))
                .rentalEndDate(LocalDate.of(2026, 11, 2))
                .rentalPrice(new BigDecimal("600000.00"))
                .depositPrice(new BigDecimal("1000000.00"))
                .build();
    }

    @Test
    @DisplayName("assessDamage: Ghi nhận vết ố nặng kèm ảnh bằng chứng thành công và chuyển món đồ sang LAUNDRY")
    void assessDamage_Success_PhysicalDamageWithEvidence() {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(200L)
                .damageType(DamageType.STAIN_HEAVY)
                .feeAmount(new BigDecimal("150000.00"))
                .description("Vết ố vang đỏ lớn ở tà áo trước")
                .evidenceImageUrl("https://cdn.chickiestudio.com/evidence/stain1.jpg")
                .build();

        sampleProductItem.setStatus(ProductItemStatus.RENTED);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(200L)).thenReturn(Optional.of(sampleItem));
        when(bookingDamageRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(bookingDamageRepository.findByDamageCode(anyString())).thenReturn(Optional.empty());

        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(invocation -> {
            BookingDamage bd = invocation.getArgument(0);
            bd.setId(10L);
            return bd;
        });

        DamageResponse mockResponse = DamageResponse.builder()
                .id(10L)
                .damageCode("DMG-20261103-0001")
                .bookingId(100L)
                .feeAmount(new BigDecimal("150000.00"))
                .damageType(DamageType.STAIN_HEAVY)
                .status(DamageStatus.ACTIVE)
                .build();
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(mockResponse);

        DamageResponse response = damageAssessmentService.assessDamage(request, "staff_thao");

        assertThat(response).isNotNull();
        assertThat(response.getId()).isEqualTo(10L);
        assertThat(response.getFeeAmount()).isEqualByComparingTo(new BigDecimal("150000.00"));
        assertThat(sampleProductItem.getStatus()).isEqualTo(ProductItemStatus.LAUNDRY);
        verify(productItemRepository).save(sampleProductItem);
        verify(bookingDamageRepository).save(any(BookingDamage.class));
    }

    @Test
    @DisplayName("assessDamage: Rách đường may sút chỉ chuyển món đồ sang MAINTENANCE")
    void assessDamage_Success_TornSeamTransitionsToMaintenance() {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(200L)
                .damageType(DamageType.TORN_SEAM)
                .feeAmount(new BigDecimal("120000.00"))
                .description("Rách chỉ gấu váy")
                .evidenceImageUrl("https://cdn.chickiestudio.com/evidence/torn1.jpg")
                .build();

        sampleProductItem.setStatus(ProductItemStatus.LAUNDRY);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(200L)).thenReturn(Optional.of(sampleItem));
        when(bookingDamageRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(bookingDamageRepository.findByDamageCode(anyString())).thenReturn(Optional.empty());
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(DamageResponse.builder().build());

        damageAssessmentService.assessDamage(request, "staff_thao");

        assertThat(sampleProductItem.getStatus()).isEqualTo(ProductItemStatus.MAINTENANCE);
        verify(productItemRepository).save(sampleProductItem);
    }

    @Test
    @DisplayName("assessDamage: Ném BadRequestException nếu đơn hàng đang ở trạng thái PENDING hoặc COMPLETED")
    void assessDamage_ThrowsBadRequest_WhenInvalidStatus() {
        sampleBooking.setStatus(BookingStatus.PENDING);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .damageType(DamageType.LATE_RETURN)
                .feeAmount(new BigDecimal("50000.00"))
                .build();

        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request, "staff_thao"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Chỉ có thể ghi nhận phụ phí / hư hại cho đơn hàng đang thực hiện");
    }

    @Test
    @DisplayName("assessDamage: Ném BadRequestException nếu hư hỏng vật lý >= 100k mà thiếu ảnh bằng chứng")
    void assessDamage_ThrowsBadRequest_WhenMissingEvidenceForLargePhysicalDamage() {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .damageType(DamageType.STAIN_HEAVY)
                .feeAmount(new BigDecimal("100000.00"))
                .evidenceImageUrl(null)
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request, "staff_thao"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("bắt buộc phải có ảnh bằng chứng đối chứng");
    }

    @Test
    @DisplayName("assessDamage: Hư hỏng vật lý dưới 100k cho phép không có ảnh bằng chứng")
    void assessDamage_Success_Under100kWithoutEvidence() {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .damageType(DamageType.TORN_SEAM)
                .feeAmount(new BigDecimal("80000.00"))
                .evidenceImageUrl("")
                .build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingDamageRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(bookingDamageRepository.findByDamageCode(anyString())).thenReturn(Optional.empty());
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(DamageResponse.builder().build());

        DamageResponse response = damageAssessmentService.assessDamage(request, "staff_thao");
        assertThat(response).isNotNull();
    }

    @Test
    @DisplayName("assessDamage: Ném BadRequestException nếu món đồ không thuộc đơn đặt thuê")
    void assessDamage_ThrowsBadRequest_WhenItemDoesNotBelongToBooking() {
        Booking otherBooking = Booking.builder().id(999L).build();
        sampleItem.setBooking(otherBooking);

        sampleProductItem.setStatus(ProductItemStatus.LAUNDRY);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(200L)).thenReturn(Optional.of(sampleItem));

        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(200L)
                .damageType(DamageType.LOST_ACCESSORY)
                .feeAmount(new BigDecimal("50000.00"))
                .build();

        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request, "staff_thao"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Món đồ không thuộc đơn đặt thuê này");
    }

    @Test
    @DisplayName("calculateLateFee: Trả đúng hạn hoặc sớm hạn thì số ngày trễ = 0 và phí phạt = 0")
    void calculateLateFee_OnTime() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        LocalDateTime returnOnTime = LocalDateTime.of(2026, 11, 2, 17, 30);
        LateFeeCalculationResponse response = damageAssessmentService.calculateLateFee(100L, returnOnTime);

        assertThat(response.getDaysLate()).isEqualTo(0);
        assertThat(response.getSuggestedLateFee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.getExplanation()).contains("đúng hạn hoặc sớm hạn");
    }

    @Test
    @DisplayName("calculateLateFee: Trả muộn ngày hôm sau trước 02:00 sáng được ân hạn miễn phạt")
    void calculateLateFee_GracePeriod() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        LocalDateTime returnInGracePeriod = LocalDateTime.of(2026, 11, 3, 1, 30);
        LateFeeCalculationResponse response = damageAssessmentService.calculateLateFee(100L, returnInGracePeriod);

        assertThat(response.isEligibleForGracePeriod()).isTrue();
        assertThat(response.getDaysLate()).isEqualTo(0);
        assertThat(response.getSuggestedLateFee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.getExplanation()).contains("thời gian ân hạn");
    }

    @Test
    @DisplayName("calculateLateFee: Trả trễ 2 ngày tính đúng 50% đơn giá thuê mỗi ngày")
    void calculateLateFee_CalculatesCorrectLateFee() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        // rental: 11/1 -> 11/2 (2 ngày, 600k -> 300k/ngày)
        // return: 11/4 14:00 (trễ 2 ngày)
        LocalDateTime returnLate = LocalDateTime.of(2026, 11, 4, 14, 0);
        LateFeeCalculationResponse response = damageAssessmentService.calculateLateFee(100L, returnLate);

        assertThat(response.getDaysLate()).isEqualTo(2);
        assertThat(response.getDailyRentalRate()).isEqualByComparingTo(new BigDecimal("300000.00"));
        // 2 * (300000 * 0.5) = 300000
        assertThat(response.getSuggestedLateFee()).isEqualByComparingTo(new BigDecimal("300000.00"));
    }

    @Test
    @DisplayName("voidDamage: Admin hủy biên bản thành công khi biên bản hợp lệ")
    void voidDamage_Success() {
        BookingDamage damage = BookingDamage.builder()
                .id(1L)
                .damageCode("DMG-20261103-0001")
                .booking(sampleBooking)
                .status(DamageStatus.ACTIVE)
                .feeAmount(new BigDecimal("100000.00"))
                .build();

        when(bookingDamageRepository.findById(1L)).thenReturn(Optional.of(damage));
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(DamageResponse.builder()
                .id(1L)
                .status(DamageStatus.VOID)
                .voidReason("Nhân viên kiểm nhầm sản phẩm")
                .voidedBy("admin_chickie")
                .build());

        VoidDamageRequest request = VoidDamageRequest.builder()
                .reason("Nhân viên kiểm nhầm sản phẩm")
                .build();

        DamageResponse response = damageAssessmentService.voidDamage(1L, request, "admin_chickie");

        assertThat(response.getStatus()).isEqualTo(DamageStatus.VOID);
        assertThat(damage.getStatus()).isEqualTo(DamageStatus.VOID);
        assertThat(damage.getVoidedBy()).isEqualTo("admin_chickie");
        assertThat(damage.getVoidReason()).isEqualTo("Nhân viên kiểm nhầm sản phẩm");
    }

    @Test
    @DisplayName("voidDamage: Ném BadRequestException nếu biên bản đã bị hủy trước đó")
    void voidDamage_ThrowsBadRequest_WhenAlreadyVoid() {
        BookingDamage damage = BookingDamage.builder()
                .id(1L)
                .booking(sampleBooking)
                .status(DamageStatus.VOID)
                .build();

        when(bookingDamageRepository.findById(1L)).thenReturn(Optional.of(damage));

        VoidDamageRequest request = VoidDamageRequest.builder().reason("Hủy lại").build();

        assertThatThrownBy(() -> damageAssessmentService.voidDamage(1L, request, "admin_chickie"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Biên bản phụ phí này đã bị hủy trước đó");
    }

    @Test
    @DisplayName("voidDamage: Ném BadRequestException nếu đơn hàng đã COMPLETED")
    void voidDamage_ThrowsBadRequest_WhenBookingCompleted() {
        sampleBooking.setStatus(BookingStatus.COMPLETED);
        BookingDamage damage = BookingDamage.builder()
                .id(1L)
                .booking(sampleBooking)
                .status(DamageStatus.ACTIVE)
                .build();

        when(bookingDamageRepository.findById(1L)).thenReturn(Optional.of(damage));

        VoidDamageRequest request = VoidDamageRequest.builder().reason("Hủy sau khi xong").build();

        assertThatThrownBy(() -> damageAssessmentService.voidDamage(1L, request, "admin_chickie"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Không thể hủy biên bản phụ phí của đơn hàng đã hoàn tất");
    }

    @Test
    @DisplayName("getDamagesByBooking: Trả về danh sách biên bản của đơn hàng")
    void getDamagesByBooking_Success() {
        when(bookingRepository.existsById(100L)).thenReturn(true);
        BookingDamage damage = BookingDamage.builder().id(1L).build();
        when(bookingDamageRepository.findByBookingIdOrderByCreatedAtDesc(100L)).thenReturn(List.of(damage));
        when(damageMapper.toResponseList(anyList())).thenReturn(List.of(DamageResponse.builder().id(1L).build()));

        List<DamageResponse> results = damageAssessmentService.getDamagesByBooking(100L);

        assertThat(results).hasSize(1);
    }

    @Test
    @DisplayName("getDamageSummary: Tính tổng phụ phí ACTIVE chuẩn xác")
    void getDamageSummary_Success() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingDamageRepository.findByBookingIdOrderByCreatedAtDesc(100L)).thenReturn(Collections.emptyList());
        when(bookingDamageRepository.sumFeeByBookingIdAndStatus(100L, DamageStatus.ACTIVE))
                .thenReturn(new BigDecimal("250000.00"));
        when(damageMapper.toResponseList(anyList())).thenReturn(Collections.emptyList());

        DamageSummaryResponse summary = damageAssessmentService.getDamageSummary(100L);

        assertThat(summary.getBookingId()).isEqualTo(100L);
        assertThat(summary.getTotalActiveDamages()).isEqualByComparingTo(new BigDecimal("250000.00"));
    }

    @Test
    @DisplayName("assessDamage: Xử lý va chạm mã định danh và tự sinh mã mới thành công")
    void assessDamage_CodeCollision_GeneratesNewCode() {
        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .damageType(DamageType.LATE_RETURN)
                .feeAmount(new BigDecimal("50000.00"))
                .build();

        BookingDamage collision = BookingDamage.builder().damageCode("DMG-20261103-0001").build();

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingDamageRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(bookingDamageRepository.findByDamageCode(anyString()))
                .thenReturn(Optional.of(collision))
                .thenReturn(Optional.empty());
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(DamageResponse.builder().build());

        DamageResponse response = damageAssessmentService.assessDamage(request, "staff_thao");

        assertThat(response).isNotNull();
        verify(bookingDamageRepository, times(2)).findByDamageCode(anyString());
    }

    @Test
    @DisplayName("assessDamage: Ném ResourceNotFoundException nếu không tìm thấy booking hoặc bookingItem")
    void assessDamage_ThrowsResourceNotFound() {
        when(bookingRepository.findById(999L)).thenReturn(Optional.empty());
        AssessDamageRequest request1 = AssessDamageRequest.builder().bookingId(999L).build();
        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request1, "staff"))
                .isInstanceOf(ResourceNotFoundException.class);

        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(888L)).thenReturn(Optional.empty());
        AssessDamageRequest request2 = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(888L)
                .damageType(DamageType.LOST_ACCESSORY)
                .feeAmount(new BigDecimal("50000.00"))
                .build();
        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request2, "staff"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("assessDamage: Món đồ không có ProductItem vật lý hoặc không thể chuyển trạng thái")
    void assessDamage_NoProductItem_Or_CannotTransition() {
        sampleItem.setProductItem(null);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(200L)).thenReturn(Optional.of(sampleItem));
        when(bookingDamageRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(bookingDamageRepository.findByDamageCode(anyString())).thenReturn(Optional.empty());
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(DamageResponse.builder().build());

        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(200L)
                .damageType(DamageType.STAIN_HEAVY)
                .feeAmount(new BigDecimal("50000.00"))
                .build();

        DamageResponse response = damageAssessmentService.assessDamage(request, "staff");
        assertThat(response).isNotNull();

        // Trường hợp món đồ RETIRED không thể chuyển sang LAUNDRY hoặc MAINTENANCE
        sampleItem.setProductItem(sampleProductItem);
        sampleProductItem.setStatus(ProductItemStatus.RETIRED);
        damageAssessmentService.assessDamage(request, "staff");
        assertThat(sampleProductItem.getStatus()).isEqualTo(ProductItemStatus.RETIRED);
    }

    @Test
    @DisplayName("assessDamage: Major damage hoặc Hardware damage chuyển sang MAINTENANCE")
    void assessDamage_HardwareDamage_TransitionsToMaintenance() {
        sampleProductItem.setStatus(ProductItemStatus.AVAILABLE);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(200L)).thenReturn(Optional.of(sampleItem));
        when(bookingDamageRepository.countByCreatedAtBetween(any(), any())).thenReturn(0L);
        when(bookingDamageRepository.findByDamageCode(anyString())).thenReturn(Optional.empty());
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        when(damageMapper.toResponse(any(BookingDamage.class))).thenReturn(DamageResponse.builder().build());

        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .bookingItemId(200L)
                .damageType(DamageType.HARDWARE_DAMAGE)
                .feeAmount(new BigDecimal("500000.00"))
                .evidenceImageUrl("https://cdn.chickiestudio.com/evidence/camera.jpg")
                .build();

        damageAssessmentService.assessDamage(request, "staff");
        assertThat(sampleProductItem.getStatus()).isEqualTo(ProductItemStatus.MAINTENANCE);
    }

    @Test
    @DisplayName("assessDamage: Ném BadRequestException nếu đơn hàng bị CANCELLED")
    void assessDamage_ThrowsBadRequest_WhenCancelled() {
        sampleBooking.setStatus(BookingStatus.CANCELLED);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));

        AssessDamageRequest request = AssessDamageRequest.builder()
                .bookingId(100L)
                .damageType(DamageType.LATE_RETURN)
                .feeAmount(new BigDecimal("50000.00"))
                .build();

        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request, "staff"))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("calculateLateFee: Truyền returnTime null thì tự động lấy thời điểm hiện tại")
    void calculateLateFee_NullReturnTime() {
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        LateFeeCalculationResponse response = damageAssessmentService.calculateLateFee(100L, null);
        assertThat(response).isNotNull();
    }

    @Test
    @DisplayName("getDamagesByBooking & calculateLateFee & voidDamage: Ném ResourceNotFoundException khi không tìm thấy entity")
    void otherMethods_ResourceNotFound() {
        when(bookingRepository.existsById(999L)).thenReturn(false);
        assertThatThrownBy(() -> damageAssessmentService.getDamagesByBooking(999L))
                .isInstanceOf(ResourceNotFoundException.class);

        when(bookingRepository.findById(999L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> damageAssessmentService.calculateLateFee(999L, null))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> damageAssessmentService.getDamageSummary(999L))
                .isInstanceOf(ResourceNotFoundException.class);

        when(bookingDamageRepository.findById(999L)).thenReturn(Optional.empty());
        VoidDamageRequest voidReq = VoidDamageRequest.builder().reason("Hủy bỏ").build();
        assertThatThrownBy(() -> damageAssessmentService.voidDamage(999L, voidReq, "admin"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @ParameterizedTest
    @EnumSource(value = DamageType.class, names = {"TORN_SEAM", "MAJOR_DAMAGE", "HARDWARE_DAMAGE"})
    @DisplayName("assessDamage: Hư hỏng vật lý bắt buộc có ảnh và đưa món đồ vào hàng đợi sửa chữa")
    void assessDamage_physicalDamage_requiresEvidenceAndSendsToMaintenance(DamageType type) {
        sampleProductItem.setStatus(ProductItemStatus.LAUNDRY);
        sampleItem.setVariant(ProductVariant.builder().size("M").product(Product.builder().name("Áo dài").build()).build());
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        when(bookingItemRepository.findById(200L)).thenReturn(Optional.of(sampleItem));
        when(bookingDamageRepository.save(any(BookingDamage.class))).thenAnswer(i -> i.getArgument(0));
        AssessDamageRequest request = AssessDamageRequest.builder().bookingId(100L).bookingItemId(200L).damageType(type)
                .feeAmount(new BigDecimal("500000")).description("Hỏng").evidenceImageUrl(" ").build();

        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request, "staff")).isInstanceOf(BadRequestException.class);
        request.setEvidenceImageUrl("/uploads/images/a.jpg");
        damageAssessmentService.assessDamage(request, "staff");

        assertThat(sampleProductItem.getStatus()).isEqualTo(ProductItemStatus.MAINTENANCE);
        verify(laundryService).syncWithItemStatus(sampleProductItem, "staff");
        verify(emailNotificationService).sendDamageAssessed(eq(sampleBooking), any(), eq(type.name()), any(), any(), any(), eq("Áo dài (Size: M)"));
    }

    @ParameterizedTest
    @EnumSource(value = BookingStatus.class, names = {"PENDING", "COMPLETED", "CANCELLED"})
    @DisplayName("assessDamage: Đơn không trong giai đoạn thực hiện bị từ chối")
    void assessDamage_inactiveBooking_throwsBadRequest(BookingStatus status) {
        sampleBooking.setStatus(status);
        when(bookingRepository.findById(100L)).thenReturn(Optional.of(sampleBooking));
        AssessDamageRequest request = AssessDamageRequest.builder().bookingId(100L).damageType(DamageType.LATE_RETURN)
                .feeAmount(BigDecimal.TEN).build();

        assertThatThrownBy(() -> damageAssessmentService.assessDamage(request, "staff")).isInstanceOf(BadRequestException.class);
    }
}
