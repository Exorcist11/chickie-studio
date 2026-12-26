package com.chickiestudio.combo.service;

import com.chickiestudio.booking.dto.BookingDraft;
import com.chickiestudio.booking.dto.BookingLine;
import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.service.BookingAllocationService;
import com.chickiestudio.booking.service.BookingService;
import com.chickiestudio.combo.dto.CreateComboBookingRequest;
import com.chickiestudio.combo.entity.Combo;
import com.chickiestudio.combo.repository.ComboRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.customer.service.CustomerService;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductVariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/** Đặt thuê combo: giữ đủ mọi món trong một giao dịch, hoặc không giữ món nào (CAT-004 BR-03). */
@Service
@RequiredArgsConstructor
public class ComboBookingService {

    private final ComboRepository comboRepository;
    private final ProductVariantRepository productVariantRepository;
    private final BookingAllocationService allocationService;
    private final BookingService bookingService;
    private final CustomerService customerService;

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse createComboBooking(CreateComboBookingRequest request) {
        allocationService.validateRentalPeriod(request.rentalStartDate(), request.rentalEndDate());
        int durationDays = BookingAllocationService.durationDays(request.rentalStartDate(), request.rentalEndDate());
        allocationService.validateMaxRentalDays(durationDays);
        customerService.assertCanBookOnline(request.customerPhone());

        Combo combo = comboRepository.findById(request.comboId())
                .filter(ComboService::isBookable)
                .orElseThrow(() -> new ResourceNotFoundException("Gói combo không tồn tại hoặc đã ngừng áp dụng"));

        List<ProductItem> items = new ArrayList<>();
        for (ProductVariant variant : resolveVariants(combo, request.variantIds())) {
            items.add(allocationService.allocateItems(variant, request.rentalStartDate(), request.rentalEndDate(), 1).get(0));
        }

        return bookingService.saveDraft(BookingDraft.builder()
                .customerName(request.customerName())
                .customerPhone(request.customerPhone())
                .customerEmail(request.customerEmail())
                .deliveryMethod(request.deliveryMethod())
                .deliveryAddress(request.deliveryAddress())
                .rentalStartDate(request.rentalStartDate())
                .rentalEndDate(request.rentalEndDate())
                .note(request.note())
                .lines(splitComboPrice(combo, items, durationDays))
                .comboName(combo.getName())
                .initialStatus(BookingStatus.PENDING)
                .createdBy("CUSTOMER")
                .historyNote("Đặt combo trực tuyến: " + combo.getName())
                .build());
    }

    /** Mỗi sản phẩm trong combo cần đúng một biến thể; sắp theo ID để khóa dữ liệu cùng một thứ tự. */
    private List<ProductVariant> resolveVariants(Combo combo, List<Long> variantIds) {
        List<ProductVariant> variants = productVariantRepository.findAllById(new HashSet<>(variantIds));
        Set<Long> selectedProducts = variants.stream().map(variant -> variant.getProduct().getId()).collect(Collectors.toSet());
        Set<Long> comboProducts = combo.getProducts().stream().map(Product::getId).collect(Collectors.toSet());
        if (variants.size() != comboProducts.size() || !selectedProducts.equals(comboProducts)) {
            throw new BadRequestException("Vui lòng chọn đúng một size cho mỗi sản phẩm trong combo");
        }
        return variants.stream().sorted(Comparator.comparing(ProductVariant::getId)).toList();
    }

    /** Chia giá trọn gói về từng món theo tỷ lệ giá lẻ; món cuối nhận phần dư làm tròn. */
    private static List<BookingLine> splitComboPrice(Combo combo, List<ProductItem> items, int durationDays) {
        BigDecimal totalRental = combo.getRentalPrice().multiply(BigDecimal.valueOf(durationDays));
        BigDecimal originalPrice = combo.getProducts().stream()
                .map(Product::getRentalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal remainingRental = totalRental;
        BigDecimal remainingDeposit = combo.getDepositPrice();
        List<BookingLine> lines = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            boolean isLast = i == items.size() - 1;
            BigDecimal price = items.get(i).getVariant().getProduct().getRentalPrice();
            BigDecimal rental = isLast ? remainingRental : share(totalRental, price, originalPrice);
            BigDecimal deposit = isLast ? remainingDeposit : share(combo.getDepositPrice(), price, originalPrice);
            remainingRental = remainingRental.subtract(rental);
            remainingDeposit = remainingDeposit.subtract(deposit);
            lines.add(BookingLine.builder().item(items.get(i)).rentalPrice(rental).depositPrice(deposit).build());
        }
        return lines;
    }

    private static BigDecimal share(BigDecimal total, BigDecimal part, BigDecimal whole) {
        return whole.signum() == 0 ? BigDecimal.ZERO : total.multiply(part).divide(whole, 0, RoundingMode.DOWN);
    }
}
