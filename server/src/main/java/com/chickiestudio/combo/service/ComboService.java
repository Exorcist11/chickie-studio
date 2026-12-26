package com.chickiestudio.combo.service;

import com.chickiestudio.combo.dto.ComboRequest;
import com.chickiestudio.combo.dto.ComboResponse;
import com.chickiestudio.combo.dto.ComboResponse.ComboProductResponse;
import com.chickiestudio.combo.entity.Combo;
import com.chickiestudio.combo.repository.ComboRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.common.util.SlugUtils;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.mapper.ProductMapper;
import com.chickiestudio.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Quản lý gói combo (CAT-004). */
@Service
@RequiredArgsConstructor
public class ComboService {

    private static final int MIN_PRODUCTS = 2;

    private final ComboRepository comboRepository;
    private final ProductRepository productRepository;
    private final ProductMapper productMapper;

    @Transactional(readOnly = true)
    public List<ComboResponse> getAllCombos() {
        return comboRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toResponse).toList();
    }

    /** Chỉ trả về combo còn đặt được: đang bật và mọi sản phẩm bên trong đang kinh doanh. */
    @Transactional(readOnly = true)
    public List<ComboResponse> getPublicCombos() {
        return comboRepository.findByIsActiveTrueOrderByCreatedAtDesc().stream()
                .filter(ComboService::isBookable)
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ComboResponse getPublicCombo(String idOrSlug) {
        return (idOrSlug.matches("^\\d+$")
                ? comboRepository.findById(Long.parseLong(idOrSlug))
                : comboRepository.findBySlug(idOrSlug))
                .filter(ComboService::isBookable)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Gói combo không tồn tại hoặc đã ngừng áp dụng"));
    }

    @Transactional
    public ComboResponse createCombo(ComboRequest request) {
        String slug = resolveSlug(request);
        if (comboRepository.existsBySlug(slug)) {
            throw new ConflictException("Đường dẫn combo đã tồn tại: " + slug);
        }
        Combo combo = new Combo();
        apply(combo, request, slug);
        return toResponse(comboRepository.save(combo));
    }

    @Transactional
    public ComboResponse updateCombo(Long id, ComboRequest request) {
        Combo combo = getEntity(id);
        String slug = resolveSlug(request);
        if (comboRepository.existsBySlugAndIdNot(slug, id)) {
            throw new ConflictException("Đường dẫn combo đã tồn tại: " + slug);
        }
        apply(combo, request, slug);
        return toResponse(comboRepository.save(combo));
    }

    /** Đơn đã đặt lưu riêng tên combo và món đồ nên xóa combo không ảnh hưởng đơn cũ. */
    @Transactional
    public void deleteCombo(Long id) {
        comboRepository.delete(getEntity(id));
    }

    static boolean isBookable(Combo combo) {
        return Boolean.TRUE.equals(combo.getIsActive())
                && combo.getProducts().size() >= MIN_PRODUCTS
                && combo.getProducts().stream().allMatch(product -> product.getStatus() == ProductStatus.ACTIVE);
    }

    private void apply(Combo combo, ComboRequest request, String slug) {
        Set<Long> productIds = new LinkedHashSet<>(request.productIds());
        if (productIds.size() < MIN_PRODUCTS) {
            throw new BadRequestException("Combo phải có ít nhất 2 sản phẩm khác nhau");
        }
        List<Product> products = productRepository.findAllById(productIds);
        if (products.size() != productIds.size()) {
            throw new BadRequestException("Có sản phẩm trong combo không tồn tại");
        }
        combo.setName(request.name().trim());
        combo.setSlug(slug);
        combo.setDescription(request.description());
        combo.setImageUrl(request.imageUrl());
        combo.setRentalPrice(request.rentalPrice());
        combo.setDepositPrice(request.depositPrice());
        combo.setIsActive(!Boolean.FALSE.equals(request.isActive()));
        combo.setProducts(new LinkedHashSet<>(products));
    }

    private static String resolveSlug(ComboRequest request) {
        String source = request.slug() != null && !request.slug().isBlank() ? request.slug() : request.name();
        String slug = SlugUtils.toSlug(source);
        if (slug.isEmpty()) {
            throw new BadRequestException("Tên combo không tạo được đường dẫn hợp lệ");
        }
        return slug;
    }

    private Combo getEntity(Long id) {
        return comboRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy gói combo với ID: " + id));
    }

    private ComboResponse toResponse(Combo combo) {
        BigDecimal originalPrice = combo.getProducts().stream()
                .map(Product::getRentalPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
        return ComboResponse.builder()
                .id(combo.getId())
                .name(combo.getName())
                .slug(combo.getSlug())
                .description(combo.getDescription())
                .imageUrl(combo.getImageUrl())
                .rentalPrice(combo.getRentalPrice())
                .depositPrice(combo.getDepositPrice())
                .originalPrice(originalPrice)
                .savings(originalPrice.subtract(combo.getRentalPrice()).max(BigDecimal.ZERO))
                .itemsCount(combo.getProducts().size())
                .isActive(combo.getIsActive())
                .products(combo.getProducts().stream().map(this::toProduct).toList())
                .build();
    }

    private ComboProductResponse toProduct(Product product) {
        return new ComboProductResponse(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getCategory().getType(),
                product.getRentalPrice(),
                productMapper.extractThumbnailUrl(product.getImages()),
                productMapper.toVariantResponseList(product.getVariants()));
    }
}
