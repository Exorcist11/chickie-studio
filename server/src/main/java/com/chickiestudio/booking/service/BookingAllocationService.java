package com.chickiestudio.booking.service;

import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductItemRepository;
import com.chickiestudio.setting.dto.SystemSettingsDto;
import com.chickiestudio.setting.service.SystemSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Kiểm tra lịch trống và phân bổ món đồ vật lý, dùng chung cho mọi loại đơn (BOK-002, BOK-008, CAT-004, CAT-007). */
@Service
@RequiredArgsConstructor
public class BookingAllocationService {

    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    private final ProductItemRepository productItemRepository;
    private final BookingItemRepository bookingItemRepository;
    private final SystemSettingService systemSettingService;

    /**
     * Khóa và chọn đủ số món đồ còn trống của biến thể.
     * Khi phân bổ nhiều biến thể trong một đơn, gọi theo thứ tự ID tăng dần để tránh deadlock.
     */
    @Transactional
    public List<ProductItem> allocateItems(ProductVariant variant, LocalDate start, LocalDate end, int quantity) {
        List<ProductItem> activeItems = productItemRepository.findActiveItemsForUpdate(variant.getId());
        if (activeItems.isEmpty() && productItemRepository.findByVariantIdOrderByIdAsc(variant.getId()).isEmpty()) {
            createDefaultItems(variant);
            activeItems = productItemRepository.findActiveItemsForUpdate(variant.getId());
        }
        if (activeItems.isEmpty()) {
            throw new ConflictException("Biến thể " + sizeLabel(variant) + " của sản phẩm '" + variant.getProduct().getName()
                    + "' hiện chưa có món đồ vật lý khả dụng trong kho");
        }
        List<ProductItem> freeItems = filterFreeItems(variant, activeItems, start, end);
        if (freeItems.size() < quantity) {
            throw new ConflictException(String.format(
                    "Rất tiếc, sản phẩm '%s' (Size %s) đã kín lịch trong khoảng thời gian từ %s đến %s. Vui lòng chọn ngày khác hoặc mẫu khác.",
                    variant.getProduct().getName(), sizeLabel(variant), start, end));
        }
        return freeItems.subList(0, quantity);
    }

    /** Đếm số món đồ còn trống mà không khóa dữ liệu, dùng để xem trước. */
    @Transactional(readOnly = true)
    public int countAvailableItems(ProductVariant variant, LocalDate start, LocalDate end) {
        List<ProductItem> activeItems = productItemRepository.findByVariantIdOrderByIdAsc(variant.getId()).stream()
                .filter(item -> item.getStatus() != ProductItemStatus.RETIRED && item.getStatus() != ProductItemStatus.MAINTENANCE)
                .toList();
        return filterFreeItems(variant, activeItems, start, end).size();
    }

    public int calculateBufferDays(Product product) {
        CategoryType type = product != null && product.getCategory() != null ? product.getCategory().getType() : null;
        return systemSettingService.getBufferDays(type);
    }

    /** Hai lượt thuê giao thoa khi khoảng [bắt đầu, kết thúc + ngày đệm] của chúng chồng lên nhau. */
    public boolean isOverlapping(LocalDate startA, LocalDate endA, LocalDate startB, LocalDate endB, int bufferDays) {
        return !startA.isAfter(endB.plusDays(bufferDays)) && !startB.isAfter(endA.plusDays(bufferDays));
    }

    public void validateRentalPeriod(LocalDate start, LocalDate end) {
        if (start.isBefore(LocalDate.now())) {
            throw new BadRequestException("Ngày nhận đồ không thể ở quá khứ");
        }
        if (end.isBefore(start)) {
            throw new BadRequestException("Ngày trả đồ không thể trước ngày nhận đồ");
        }
    }

    public void validateMaxRentalDays(int durationDays) {
        int maxDays = systemSettingService.getSettings().maxRentalDays();
        if (durationDays > maxDays) {
            throw new BadRequestException("Mỗi lượt thuê tối đa " + maxDays + " ngày. Vui lòng liên hệ cửa hàng nếu cần thuê dài hơn");
        }
    }

    public static int durationDays(LocalDate start, LocalDate end) {
        return Math.max(1, (int) ChronoUnit.DAYS.between(start, end) + 1);
    }

    /** Tiền cọc đã khai báo của sản phẩm; nếu chưa khai báo thì lấy theo tỷ lệ cọc cấu hình (SET-001). */
    public BigDecimal calculateDeposit(Product product, BigDecimal rentalPrice) {
        BigDecimal deposit = product.getDepositPrice();
        if (deposit != null && deposit.signum() > 0) {
            return deposit;
        }
        SystemSettingsDto settings = systemSettingService.getSettings();
        return rentalPrice.multiply(BigDecimal.valueOf(settings.defaultDepositRatePercent()))
                .divide(ONE_HUNDRED, 0, RoundingMode.HALF_UP);
    }

    public BigDecimal calculateRental(Product product, int durationDays) {
        BigDecimal pricePerDay = product.getRentalPrice() != null ? product.getRentalPrice() : BigDecimal.ZERO;
        return pricePerDay.multiply(BigDecimal.valueOf(durationDays));
    }

    private List<ProductItem> filterFreeItems(ProductVariant variant, List<ProductItem> items, LocalDate start, LocalDate end) {
        int bufferDays = calculateBufferDays(variant.getProduct());
        Set<Long> busyItemIds = new HashSet<>();
        for (BookingItem booked : bookingItemRepository.findOverlappingItems(
                variant.getId(), start.minusDays(bufferDays), end.plusDays(bufferDays), BookingStatus.CANCELLED)) {
            if (booked.getProductItem() != null
                    && isOverlapping(start, end, booked.getRentalStartDate(), booked.getRentalEndDate(), bufferDays)) {
                busyItemIds.add(booked.getProductItem().getId());
            }
        }
        return items.stream().filter(item -> !busyItemIds.contains(item.getId())).toList();
    }

    private void createDefaultItems(ProductVariant variant) {
        productItemRepository.saveAll(List.of(
                defaultItem(variant, "-01", "Sẵn sàng tại Studio Chickie"),
                defaultItem(variant, "-02", "Món đồ dự phòng sẵn sàng tại Studio Chickie")));
    }

    private static ProductItem defaultItem(ProductVariant variant, String suffix, String note) {
        return ProductItem.builder()
                .variant(variant)
                .itemCode(variant.getSku() + suffix)
                .status(ProductItemStatus.AVAILABLE)
                .note(note)
                .build();
    }

    private static String sizeLabel(ProductVariant variant) {
        return variant.getSize() != null ? variant.getSize() : "Chuẩn";
    }
}
