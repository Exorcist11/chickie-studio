package com.chickiestudio.content.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.content.dto.HomeFeaturedResponse;
import com.chickiestudio.content.dto.BannerResponse;
import com.chickiestudio.content.service.BannerService;
import com.chickiestudio.content.service.HomeFeaturedService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public/home")
@RequiredArgsConstructor
public class PublicHomeController {

    private final HomeFeaturedService homeFeaturedService;
    private final BannerService bannerService;

    @GetMapping("/featured")
    public ResponseEntity<ApiResponse<HomeFeaturedResponse>> getHomeFeatured() {
        HomeFeaturedResponse response = homeFeaturedService.getHomeFeaturedData();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    /** Danh sách rỗng nghĩa là website dùng banner mặc định. */
    @GetMapping("/banners")
    public ResponseEntity<ApiResponse<List<BannerResponse>>> getBanners() {
        return ResponseEntity.ok(ApiResponse.success(bannerService.getVisibleBanners()));
    }
}
