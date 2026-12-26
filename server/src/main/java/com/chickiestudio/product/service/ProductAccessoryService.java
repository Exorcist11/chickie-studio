package com.chickiestudio.product.service;

import com.chickiestudio.booking.service.BookingAllocationService;
import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.product.dto.AccessoryResponse;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.mapper.ProductMapper;
import com.chickiestudio.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Gợi ý phụ kiện thuê kèm sản phẩm (CAT-007). */
@Service
@RequiredArgsConstructor
public class ProductAccessoryService {

    private static final int FALLBACK_LIMIT = 4;

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final BookingAllocationService allocationService;

    /** Ưu tiên phụ kiện cửa hàng đã liên kết; chưa có thì lấy top 4 phụ kiện được thuê nhiều nhất. */
    @Transactional(readOnly = true)
    public List<AccessoryResponse> getRecommendedAccessories(Long productId, LocalDate start, LocalDate end) {
        Product product = getProduct(productId);
        if (product.getCategory().getType() == CategoryType.ACCESSORY) {
            return List.of();
        }
        List<Product> accessories = product.getRelatedAccessories().stream()
                .filter(accessory -> accessory.getStatus() == ProductStatus.ACTIVE && isAccessory(accessory))
                .toList();
        if (accessories.isEmpty()) {
            accessories = productRepository.findTopAccessories(ProductStatus.ACTIVE, PageRequest.of(0, FALLBACK_LIMIT));
        }
        return accessories.stream().map(accessory -> toResponse(accessory, start, end)).toList();
    }

    /** Danh sách phụ kiện đã liên kết thủ công, dùng cho màn hình CRM. */
    @Transactional(readOnly = true)
    public List<AccessoryResponse> getLinkedAccessories(Long productId) {
        return getProduct(productId).getRelatedAccessories().stream()
                .map(accessory -> toResponse(accessory, null, null))
                .toList();
    }

    @Transactional
    public List<AccessoryResponse> updateLinkedAccessories(Long productId, List<Long> accessoryIds) {
        Product product = getProduct(productId);
        Set<Long> uniqueIds = new HashSet<>(accessoryIds);
        List<Product> accessories = productRepository.findAllById(uniqueIds);
        if (accessories.size() != uniqueIds.size() || !accessories.stream().allMatch(ProductAccessoryService::isAccessory)) {
            throw new BadRequestException("Chỉ được liên kết sản phẩm thuộc danh mục phụ kiện");
        }
        product.setRelatedAccessories(new LinkedHashSet<>(accessories));
        productRepository.save(product);
        return accessories.stream().map(accessory -> toResponse(accessory, null, null)).toList();
    }

    private AccessoryResponse toResponse(Product accessory, LocalDate start, LocalDate end) {
        Boolean available = null;
        if (start != null && end != null && !end.isBefore(start)) {
            available = accessory.getVariants().stream()
                    .anyMatch(variant -> allocationService.countAvailableItems(variant, start, end) > 0);
        }
        BigDecimal deposit = allocationService.calculateDeposit(accessory, accessory.getRentalPrice());
        return new AccessoryResponse(accessory.getId(), accessory.getName(), accessory.getSlug(), accessory.getRentalPrice(),
                deposit, productMapper.extractThumbnailUrl(accessory.getImages()), available);
    }

    private Product getProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + id));
    }

    private static boolean isAccessory(Product product) {
        return product.getCategory().getType() == CategoryType.ACCESSORY;
    }
}
