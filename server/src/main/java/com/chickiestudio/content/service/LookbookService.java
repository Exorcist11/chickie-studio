package com.chickiestudio.content.service;

import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.content.dto.LookbookItemRequest;
import com.chickiestudio.content.dto.LookbookRequest;
import com.chickiestudio.content.dto.LookbookResponse;
import com.chickiestudio.content.dto.LookbookResponse.HotspotResponse;
import com.chickiestudio.content.dto.LookbookResponse.LookbookItemResponse;
import com.chickiestudio.content.entity.Hotspot;
import com.chickiestudio.content.entity.Lookbook;
import com.chickiestudio.content.entity.LookbookItem;
import com.chickiestudio.content.repository.LookbookRepository;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.mapper.ProductMapper;
import com.chickiestudio.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Bộ sưu tập ảnh có điểm ghim sản phẩm (CNT-005). */
@Service
@RequiredArgsConstructor
public class LookbookService {

    private final LookbookRepository lookbookRepository;
    private final ProductRepository productRepository;
    private final ProductMapper productMapper;

    @Transactional(readOnly = true)
    public List<LookbookResponse> getPublicLookbooks() {
        return lookbookRepository.findByIsActiveTrueOrderByCreatedAtDesc().stream().map(LookbookService::toSummary).toList();
    }

    /** Điểm ghim trỏ tới sản phẩm đã ngừng kinh doanh được ẩn khỏi website. */
    @Transactional(readOnly = true)
    public LookbookResponse getPublicLookbook(String slug) {
        return lookbookRepository.findBySlugAndIsActiveTrue(slug)
                .map(lookbook -> toDetail(lookbook, true))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bộ sưu tập"));
    }

    @Transactional(readOnly = true)
    public List<LookbookResponse> getLookbooks() {
        return lookbookRepository.findAllByOrderByCreatedAtDesc().stream().map(LookbookService::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public LookbookResponse getLookbook(Long id) {
        return toDetail(getEntity(id), false);
    }

    @Transactional
    public LookbookResponse createLookbook(LookbookRequest request) {
        Lookbook lookbook = new Lookbook();
        lookbook.setSlug(ContentSlugs.resolve(request.slug(), request.title(), lookbookRepository::existsBySlug));
        return save(lookbook, request);
    }

    @Transactional
    public LookbookResponse updateLookbook(Long id, LookbookRequest request) {
        Lookbook lookbook = getEntity(id);
        lookbook.setSlug(ContentSlugs.resolve(request.slug(), request.title(),
                slug -> lookbookRepository.existsBySlugAndIdNot(slug, id)));
        return save(lookbook, request);
    }

    @Transactional
    public void deleteLookbook(Long id) {
        lookbookRepository.delete(getEntity(id));
    }

    @Transactional
    public LookbookResponse addItem(Long lookbookId, LookbookItemRequest request) {
        Lookbook lookbook = getEntity(lookbookId);
        LookbookItem item = new LookbookItem();
        item.setLookbook(lookbook);
        item.setSortOrder(lookbook.getItems().size());
        applyItem(item, request);
        lookbook.getItems().add(item);
        return toDetail(lookbookRepository.saveAndFlush(lookbook), false);
    }

    @Transactional
    public LookbookResponse updateItem(Long lookbookId, Long itemId, LookbookItemRequest request) {
        Lookbook lookbook = getEntity(lookbookId);
        applyItem(getItem(lookbook, itemId), request);
        return toDetail(lookbookRepository.save(lookbook), false);
    }

    @Transactional
    public LookbookResponse deleteItem(Long lookbookId, Long itemId) {
        Lookbook lookbook = getEntity(lookbookId);
        lookbook.getItems().remove(getItem(lookbook, itemId));
        return toDetail(lookbookRepository.save(lookbook), false);
    }

    private LookbookResponse save(Lookbook lookbook, LookbookRequest request) {
        lookbook.setTitle(request.title().trim());
        lookbook.setCoverImageUrl(request.coverImageUrl());
        lookbook.setDescription(request.description());
        lookbook.setSeason(request.season() == null || request.season().isBlank() ? null : request.season());
        lookbook.setIsActive(!Boolean.FALSE.equals(request.isActive()));
        return toDetail(lookbookRepository.save(lookbook), false);
    }

    private void applyItem(LookbookItem item, LookbookItemRequest request) {
        List<Hotspot> hotspots = request.hotspots() == null ? List.of() : request.hotspots();
        Set<Long> productIds = hotspots.stream().map(Hotspot::productId).collect(Collectors.toSet());
        if (productRepository.findAllById(productIds).size() != productIds.size()) {
            throw new BadRequestException("Có điểm ghim trỏ tới sản phẩm không tồn tại");
        }
        item.setImageUrl(request.imageUrl());
        item.setCaption(request.caption());
        item.setHotspots(hotspots);
        if (request.sortOrder() != null) {
            item.setSortOrder(request.sortOrder());
        }
    }

    private static LookbookItem getItem(Lookbook lookbook, Long itemId) {
        return lookbook.getItems().stream()
                .filter(item -> item.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy ảnh trong bộ sưu tập"));
    }

    private Lookbook getEntity(Long id) {
        return lookbookRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bộ sưu tập với ID: " + id));
    }

    private static LookbookResponse toSummary(Lookbook lookbook) {
        return toResponse(lookbook, List.of());
    }

    private LookbookResponse toDetail(Lookbook lookbook, boolean onlyActiveProducts) {
        Set<Long> productIds = lookbook.getItems().stream()
                .flatMap(item -> hotspotsOf(item).stream()).map(Hotspot::productId).collect(Collectors.toSet());
        Map<Long, Product> products = productRepository.findAllById(productIds).stream()
                .filter(product -> !onlyActiveProducts || product.getStatus() == ProductStatus.ACTIVE)
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        return toResponse(lookbook, lookbook.getItems().stream()
                .map(item -> new LookbookItemResponse(item.getId(), item.getImageUrl(), item.getCaption(), item.getSortOrder(),
                        hotspotsOf(item).stream()
                                .filter(hotspot -> products.containsKey(hotspot.productId()))
                                .map(hotspot -> toHotspot(hotspot, products.get(hotspot.productId())))
                                .toList()))
                .toList());
    }

    private HotspotResponse toHotspot(Hotspot hotspot, Product product) {
        return new HotspotResponse(hotspot.x(), hotspot.y(), product.getId(), product.getName(), product.getSlug(),
                productMapper.extractThumbnailUrl(product.getImages()), product.getRentalPrice());
    }

    private static List<Hotspot> hotspotsOf(LookbookItem item) {
        return item.getHotspots() == null ? List.of() : item.getHotspots();
    }

    private static LookbookResponse toResponse(Lookbook lookbook, List<LookbookItemResponse> items) {
        return new LookbookResponse(lookbook.getId(), lookbook.getTitle(), lookbook.getSlug(), lookbook.getCoverImageUrl(),
                lookbook.getDescription(), lookbook.getSeason(), lookbook.getIsActive(), lookbook.getItems().size(), items);
    }
}
