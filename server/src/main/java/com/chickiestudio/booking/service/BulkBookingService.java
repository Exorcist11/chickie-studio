package com.chickiestudio.booking.service;

import com.chickiestudio.booking.dto.BookingDraft;
import com.chickiestudio.booking.dto.BookingLine;
import com.chickiestudio.booking.dto.BookingResponse;
import com.chickiestudio.booking.dto.BulkCheckRequest;
import com.chickiestudio.booking.dto.BulkCreateRequest;
import com.chickiestudio.booking.dto.BulkExcelRow;
import com.chickiestudio.booking.dto.BulkMemberRequest;
import com.chickiestudio.booking.dto.BulkPreviewResponse;
import com.chickiestudio.booking.dto.BulkPreviewResponse.BulkPreviewRow;
import com.chickiestudio.booking.dto.BulkPreviewResponse.VariantOption;
import com.chickiestudio.booking.dto.ChangeMemberVariantRequest;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.entity.BookingStatusHistory;
import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.booking.repository.BookingStatusHistoryRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductRepository;
import com.chickiestudio.product.repository.ProductVariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

/** Đơn thuê nhóm kỷ yếu số lượng lớn (BOK-008). */
@Service
@RequiredArgsConstructor
public class BulkBookingService {

    private static final int MIN_GROUP_SIZE = 10;
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final Set<BookingStatus> EDITABLE_STATUSES =
            Set.of(BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.DEPOSITED);

    private final BulkExcelService excelService;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final BookingAllocationService allocationService;
    private final BookingService bookingService;

    /** Đọc file Excel, khớp sản phẩm - size và kiểm tra tồn kho. */
    @Transactional(readOnly = true)
    public BulkPreviewResponse parseExcel(MultipartFile file, LocalDate start, LocalDate end) {
        allocationService.validateRentalPeriod(start, end);
        Map<String, Optional<Product>> productsByCode = new HashMap<>();
        List<MemberSelection> members = excelService.parse(file).stream().map(row -> {
            Optional<Product> product = productsByCode.computeIfAbsent(
                    row.productCode().toUpperCase(Locale.ROOT), productRepository::findByProductCode);
            return matchRow(row, product.orElse(null));
        }).toList();
        return buildPreview(members, start, end);
    }

    @Transactional(readOnly = true)
    public BulkPreviewResponse checkAvailability(BulkCheckRequest request) {
        allocationService.validateRentalPeriod(request.rentalStartDate(), request.rentalEndDate());
        Map<Long, ProductVariant> variants = loadVariants(request.members());
        List<MemberSelection> members = new ArrayList<>();
        for (int i = 0; i < request.members().size(); i++) {
            BulkMemberRequest member = request.members().get(i);
            ProductVariant variant = variants.get(member.variantId());
            members.add(new MemberSelection(i + 1, member.memberName(), member.memberPhone(), variant.getProduct(), variant, null));
        }
        return buildPreview(members, request.rentalStartDate(), request.rentalEndDate());
    }

    /** Tạo một đơn duy nhất cho cả nhóm; thiếu một món thì không tạo đơn. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse createGroupBooking(BulkCreateRequest request, String username) {
        LocalDate start = request.rentalStartDate();
        LocalDate end = request.rentalEndDate();
        allocationService.validateRentalPeriod(start, end);
        int groupSize = request.members().size();
        if (groupSize < MIN_GROUP_SIZE) {
            throw new BadRequestException("Đơn nhóm phải có từ " + MIN_GROUP_SIZE + " bộ trang phục trở lên");
        }

        Map<Long, ProductVariant> variants = loadVariants(request.members());
        // TreeMap để khóa kho theo ID tăng dần, tránh deadlock giữa các đơn
        Map<Long, Integer> quantities = new TreeMap<>();
        request.members().forEach(member -> quantities.merge(member.variantId(), 1, Integer::sum));
        Map<Long, Deque<ProductItem>> allocated = new HashMap<>();
        quantities.forEach((variantId, quantity) -> allocated.put(variantId,
                new ArrayDeque<>(allocationService.allocateItems(variants.get(variantId), start, end, quantity))));

        int durationDays = BookingAllocationService.durationDays(start, end);
        List<BookingLine> lines = request.members().stream().map(member -> {
            Product product = variants.get(member.variantId()).getProduct();
            BigDecimal rental = allocationService.calculateRental(product, durationDays);
            return BookingLine.builder()
                    .item(allocated.get(member.variantId()).poll())
                    .rentalPrice(rental)
                    .depositPrice(allocationService.calculateDeposit(product, rental))
                    .memberName(member.memberName().trim())
                    .memberPhone(member.memberPhone())
                    .build();
        }).toList();
        BigDecimal grossRental = lines.stream().map(BookingLine::rentalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        int discountPercent = discountPercent(groupSize);

        return bookingService.saveDraft(BookingDraft.builder()
                .customerName(request.customerName())
                .customerPhone(request.customerPhone())
                .customerEmail(request.customerEmail())
                .deliveryMethod(request.deliveryMethod())
                .deliveryAddress(request.deliveryAddress())
                .rentalStartDate(start)
                .rentalEndDate(end)
                .note(request.note())
                .lines(lines)
                .discountAmount(percentOf(grossRental, discountPercent))
                .groupName(request.groupName().trim())
                // Nhân viên đã xác nhận trực tiếp với nhóm nên đơn không bị tự hủy sau hạn giữ chỗ
                .initialStatus(BookingStatus.CONFIRMED)
                .createdBy(username)
                .historyNote(String.format("Tạo đơn nhóm %d bộ, chiết khấu %d%%", groupSize, discountPercent))
                .build());
    }

    /** Đổi size cho một thành viên mà không ảnh hưởng món đồ của người khác; giữ nguyên giá đã chốt. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse changeMemberVariant(Long bookingId, Long bookingItemId, ChangeMemberVariantRequest request, String username) {
        Booking booking = getBooking(bookingId);
        if (!EDITABLE_STATUSES.contains(booking.getStatus())) {
            throw new BadRequestException("Chỉ có thể đổi size trước khi bàn giao đồ");
        }
        BookingItem bookingItem = booking.getItems().stream()
                .filter(item -> item.getId().equals(bookingItemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món đồ trong đơn thuê"));
        ProductVariant newVariant = productVariantRepository.findById(request.variantId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy size đã chọn"));
        ProductVariant oldVariant = bookingItem.getVariant();
        if (!newVariant.getProduct().getId().equals(oldVariant.getProduct().getId())) {
            throw new BadRequestException("Chỉ có thể đổi sang size hoặc màu khác của cùng sản phẩm");
        }
        if (newVariant.getId().equals(oldVariant.getId())) {
            throw new BadRequestException("Size mới phải khác size hiện tại");
        }

        ProductItem newItem = allocationService.allocateItems(
                newVariant, bookingItem.getRentalStartDate(), bookingItem.getRentalEndDate(), 1).get(0);
        bookingItem.setVariant(newVariant);
        bookingItem.setProductItem(newItem);
        bookingRepository.save(booking);
        historyRepository.save(BookingStatusHistory.builder()
                .booking(booking)
                .fromStatus(booking.getStatus())
                .toStatus(booking.getStatus())
                .action("CHANGE_MEMBER_SIZE")
                .changedBy(username)
                .note(String.format("[ĐỔI SIZE] %s: %s sang %s. Lý do: %s",
                        Objects.requireNonNullElse(bookingItem.getMemberName(), booking.getCustomerName()),
                        oldVariant.getSize(), newVariant.getSize(), request.reason().trim()))
                .build());
        return bookingService.getBookingById(bookingId);
    }

    @Transactional(readOnly = true)
    public byte[] exportPackingList(Long bookingId) {
        return excelService.createPackingList(getBooking(bookingId));
    }

    public byte[] createTemplate() {
        return excelService.createTemplate();
    }

    static int discountPercent(int groupSize) {
        if (groupSize >= 45) {
            return 20;
        }
        if (groupSize >= 30) {
            return 15;
        }
        return groupSize >= 15 ? 10 : 0;
    }

    /** Gợi ý size theo chiều cao và cân nặng khi file không ghi size. */
    static String suggestSize(Double heightCm, Double weightKg) {
        if (heightCm == null || weightKg == null) {
            return null;
        }
        if (heightCm < 158 && weightKg < 48) {
            return "S";
        }
        if (heightCm < 165 && weightKg < 55) {
            return "M";
        }
        return heightCm < 172 && weightKg < 65 ? "L" : "XL";
    }

    private static MemberSelection matchRow(BulkExcelRow row, Product product) {
        if (product == null || product.getStatus() != ProductStatus.ACTIVE) {
            return new MemberSelection(row.rowNumber(), row.memberName(), row.memberPhone(), null, null,
                    "Không tìm thấy sản phẩm có mã '" + row.productCode() + "'");
        }
        String size = row.size().isEmpty() ? suggestSize(row.heightCm(), row.weightKg()) : row.size();
        ProductVariant variant = product.getVariants().stream()
                .filter(candidate -> candidate.getSize().equalsIgnoreCase(size))
                .filter(candidate -> row.color().isEmpty() || candidate.getColor().equalsIgnoreCase(row.color()))
                .findFirst()
                .orElse(null);
        String error = variant == null ? "Sản phẩm không có size/màu phù hợp" : null;
        return new MemberSelection(row.rowNumber(), row.memberName(), row.memberPhone(), product, variant, error);
    }

    private BulkPreviewResponse buildPreview(List<MemberSelection> members, LocalDate start, LocalDate end) {
        Map<Long, Integer> remaining = new HashMap<>();
        members.stream().map(MemberSelection::product).filter(Objects::nonNull).distinct()
                .flatMap(product -> product.getVariants().stream())
                .forEach(variant -> remaining.computeIfAbsent(variant.getId(),
                        id -> allocationService.countAvailableItems(variant, start, end)));

        // Trừ dần tồn kho theo thứ tự danh sách để chỉ đánh dấu thiếu đúng số người vượt quá
        List<Boolean> availability = members.stream().map(member -> {
            if (member.variant() == null || remaining.get(member.variant().getId()) <= 0) {
                return false;
            }
            remaining.merge(member.variant().getId(), -1, Integer::sum);
            return true;
        }).toList();

        int durationDays = BookingAllocationService.durationDays(start, end);
        BigDecimal grossRental = BigDecimal.ZERO;
        BigDecimal totalDeposit = BigDecimal.ZERO;
        List<BulkPreviewRow> rows = new ArrayList<>();
        for (int i = 0; i < members.size(); i++) {
            MemberSelection member = members.get(i);
            if (member.variant() != null) {
                BigDecimal rental = allocationService.calculateRental(member.product(), durationDays);
                grossRental = grossRental.add(rental);
                totalDeposit = totalDeposit.add(allocationService.calculateDeposit(member.product(), rental));
            }
            rows.add(toRow(member, availability.get(i), remaining));
        }

        int availableCount = (int) availability.stream().filter(Boolean::booleanValue).count();
        int discountPercent = discountPercent(members.size());
        BigDecimal discount = percentOf(grossRental, discountPercent);
        return BulkPreviewResponse.builder()
                .rows(rows)
                .totalMembers(members.size())
                .availableMembers(availableCount)
                .discountPercent(discountPercent)
                .grossRental(grossRental)
                .discountAmount(discount)
                .totalRental(grossRental.subtract(discount))
                .totalDeposit(totalDeposit)
                .canCreate(availableCount == members.size() && members.size() >= MIN_GROUP_SIZE)
                .build();
    }

    private static BulkPreviewRow toRow(MemberSelection member, boolean available, Map<Long, Integer> remaining) {
        Product product = member.product();
        ProductVariant variant = member.variant();
        String error = member.error();
        if (error == null && !available) {
            error = "Kho không đủ size " + variant.getSize() + " trong ngày đã chọn";
        }
        List<VariantOption> options = product == null ? List.of() : product.getVariants().stream()
                .map(option -> new VariantOption(option.getId(), option.getSize(), option.getColor(), remaining.get(option.getId())))
                .toList();
        return BulkPreviewRow.builder()
                .rowNumber(member.rowNumber())
                .memberName(member.memberName())
                .memberPhone(member.memberPhone())
                .productId(product != null ? product.getId() : null)
                .productName(product != null ? product.getName() : null)
                .variantId(variant != null ? variant.getId() : null)
                .size(variant != null ? variant.getSize() : null)
                .color(variant != null ? variant.getColor() : null)
                .available(available)
                .error(error)
                .options(options)
                .build();
    }

    private Map<Long, ProductVariant> loadVariants(List<BulkMemberRequest> members) {
        Map<Long, ProductVariant> variants = new HashMap<>();
        Set<Long> ids = members.stream().map(BulkMemberRequest::variantId).collect(Collectors.toSet());
        productVariantRepository.findAllById(ids).stream()
                .filter(variant -> variant.getProduct().getStatus() == ProductStatus.ACTIVE)
                .forEach(variant -> variants.put(variant.getId(), variant));
        if (variants.size() != ids.size()) {
            throw new BadRequestException("Danh sách có trang phục không tồn tại hoặc đã ngừng cho thuê");
        }
        return variants;
    }

    private Booking getBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt thuê với ID: " + id));
    }

    private static BigDecimal percentOf(BigDecimal amount, int percent) {
        return amount.multiply(BigDecimal.valueOf(percent)).divide(ONE_HUNDRED, 0, RoundingMode.HALF_UP);
    }

    private record MemberSelection(int rowNumber, String memberName, String memberPhone, Product product, ProductVariant variant, String error) {
    }
}
