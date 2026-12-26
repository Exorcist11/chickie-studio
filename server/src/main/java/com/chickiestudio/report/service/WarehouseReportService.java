package com.chickiestudio.report.service;

import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.category.entity.Category;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.mapper.ProductMapper;
import com.chickiestudio.product.repository.ProductRepository;
import com.chickiestudio.report.dto.CategoryUtilizationResponse;
import com.chickiestudio.report.dto.DeadStockResponse;
import com.chickiestudio.report.dto.TopProductResponse;
import com.chickiestudio.report.repository.ReportRepository;
import com.chickiestudio.report.repository.ReportRepository.ItemCount;
import com.chickiestudio.report.repository.ReportRepository.LastRental;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Thống kê hiệu suất sản phẩm và kho đồ (RPT-003). */
@Service
@RequiredArgsConstructor
public class WarehouseReportService {

    private static final int NEW_PRODUCT_DAYS = 7;
    private static final double PERCENT = 100.0;
    /** Đơn mà khách đã thực nhận đồ (BR-01). */
    private static final Set<BookingStatus> RENTED_STATUSES =
            Set.of(BookingStatus.DELIVERED, BookingStatus.OVERDUE, BookingStatus.RETURNED, BookingStatus.COMPLETED);

    private final BookingItemRepository bookingItemRepository;
    private final ProductRepository productRepository;
    private final ReportRepository reportRepository;
    private final ProductMapper productMapper;

    @Transactional(readOnly = true)
    public List<TopProductResponse> getTopProducts(LocalDate start, LocalDate end, int limit) {
        RevenueReportService.validateRange(start, end);
        Map<Long, Long> itemCounts = countItems();
        long periodDays = daysBetween(start, end);
        return bookingItemRepository.findRentedItems(RENTED_STATUSES, start, end).stream()
                .collect(Collectors.groupingBy(item -> item.getVariant().getProduct()))
                .entrySet().stream()
                .map(entry -> {
                    Product product = entry.getKey();
                    List<BookingItem> rentals = entry.getValue();
                    BigDecimal revenue = rentals.stream().map(BookingItem::getRentalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
                    long rentedDays = rentals.stream().mapToLong(item -> rentedDays(item, start, end)).sum();
                    return new TopProductResponse(product.getId(), product.getName(), product.getCategory().getName(),
                            productMapper.extractThumbnailUrl(product.getImages()), rentals.size(), revenue,
                            percent(rentedDays, itemCounts.getOrDefault(product.getId(), 0L) * periodDays));
                })
                .sorted(Comparator.comparingLong(TopProductResponse::rentalCount).reversed()
                        .thenComparing(TopProductResponse::revenue, Comparator.reverseOrder()))
                .limit(limit)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CategoryUtilizationResponse> getUtilization(LocalDate start, LocalDate end) {
        RevenueReportService.validateRange(start, end);
        Map<Long, Long> itemCounts = countItems();
        long periodDays = daysBetween(start, end);
        Map<Long, Long> rentedDays = bookingItemRepository.findRentedItems(RENTED_STATUSES, start, end).stream()
                .collect(Collectors.groupingBy(item -> item.getVariant().getProduct().getCategory().getId(),
                        Collectors.summingLong(item -> rentedDays(item, start, end))));
        return productRepository.findAll().stream()
                .collect(Collectors.groupingBy(product -> product.getCategory().getId()))
                .values().stream()
                .map(products -> {
                    Category category = products.get(0).getCategory();
                    long items = products.stream().mapToLong(product -> itemCounts.getOrDefault(product.getId(), 0L)).sum();
                    long rented = rentedDays.getOrDefault(category.getId(), 0L);
                    return new CategoryUtilizationResponse(category.getId(), category.getName(), items, rented,
                            items * periodDays, percent(rented, items * periodDays));
                })
                .filter(category -> category.itemCount() > 0)
                .sorted(Comparator.comparingDouble(CategoryUtilizationResponse::utilizationPercent).reversed())
                .toList();
    }

    /** Sản phẩm không có khách thuê trong {@code inactiveDays} ngày; bỏ qua đồ nhập dưới 7 ngày. */
    @Transactional(readOnly = true)
    public List<DeadStockResponse> getDeadStock(int inactiveDays) {
        LocalDate today = LocalDate.now();
        Map<Long, Long> itemCounts = countItems();
        Map<Long, LocalDate> lastRentals = reportRepository.findLastRentals(RENTED_STATUSES).stream()
                .collect(Collectors.toMap(LastRental::getProductId, LastRental::getLastDate));
        return productRepository.findAll().stream()
                .filter(product -> product.getStatus() == ProductStatus.ACTIVE)
                .filter(product -> !product.getCreatedAt().toLocalDate().isAfter(today.minusDays(NEW_PRODUCT_DAYS)))
                .map(product -> {
                    LocalDate lastRented = lastRentals.get(product.getId());
                    LocalDate idleSince = lastRented != null ? lastRented : product.getCreatedAt().toLocalDate();
                    return new DeadStockResponse(product.getId(), product.getName(), product.getCategory().getName(),
                            productMapper.extractThumbnailUrl(product.getImages()), product.getRentalPrice(),
                            itemCounts.getOrDefault(product.getId(), 0L), lastRented,
                            Math.max(0, ChronoUnit.DAYS.between(idleSince, today)));
                })
                .filter(product -> product.idleDays() >= inactiveDays || product.lastRentedDate() == null)
                .sorted(Comparator.comparingLong(DeadStockResponse::idleDays).reversed())
                .toList();
    }

    private Map<Long, Long> countItems() {
        return reportRepository.countItemsByProduct().stream().collect(Collectors.toMap(ItemCount::getProductId, ItemCount::getTotal));
    }

    private static long rentedDays(BookingItem item, LocalDate start, LocalDate end) {
        LocalDate from = item.getRentalStartDate().isBefore(start) ? start : item.getRentalStartDate();
        LocalDate to = item.getRentalEndDate().isAfter(end) ? end : item.getRentalEndDate();
        return daysBetween(from, to);
    }

    private static long daysBetween(LocalDate start, LocalDate end) {
        return ChronoUnit.DAYS.between(start, end) + 1;
    }

    private static double percent(long part, long whole) {
        return whole == 0 ? 0 : Math.min(PERCENT, Math.round(part * PERCENT * 10 / whole) / 10.0);
    }
}
