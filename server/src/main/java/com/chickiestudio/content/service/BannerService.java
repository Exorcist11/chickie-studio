package com.chickiestudio.content.service;

import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.content.dto.BannerRequest;
import com.chickiestudio.content.dto.BannerResponse;
import com.chickiestudio.content.entity.HeroBanner;
import com.chickiestudio.content.mapper.ContentMapper;
import com.chickiestudio.content.repository.HeroBannerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/** Banner trang chủ có hẹn giờ hiển thị (SET-002). */
@Service
@RequiredArgsConstructor
public class BannerService {

    private final HeroBannerRepository bannerRepository;
    private final ContentMapper contentMapper;

    @Transactional(readOnly = true)
    public List<BannerResponse> getVisibleBanners() {
        return bannerRepository.findVisible(LocalDateTime.now()).stream().map(contentMapper::toBannerResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<BannerResponse> getBanners() {
        return bannerRepository.findAllByOrderBySortOrderAscIdAsc().stream().map(contentMapper::toBannerResponse).toList();
    }

    @Transactional
    public BannerResponse createBanner(BannerRequest request) {
        return save(new HeroBanner(), request);
    }

    @Transactional
    public BannerResponse updateBanner(Long id, BannerRequest request) {
        return save(getEntity(id), request);
    }

    @Transactional
    public void deleteBanner(Long id) {
        bannerRepository.delete(getEntity(id));
    }

    private BannerResponse save(HeroBanner banner, BannerRequest request) {
        if (request.startDate() != null && request.endDate() != null && !request.endDate().isAfter(request.startDate())) {
            throw new BadRequestException("Thời gian kết thúc phải sau thời gian bắt đầu");
        }
        contentMapper.updateBanner(banner, request);
        return contentMapper.toBannerResponse(bannerRepository.save(banner));
    }

    private HeroBanner getEntity(Long id) {
        return bannerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy banner với ID: " + id));
    }
}
