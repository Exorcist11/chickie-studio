package com.chickiestudio.setting.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.setting.dto.PublicSettingsResponse;
import com.chickiestudio.setting.service.SystemSettingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/system-settings")
@RequiredArgsConstructor
public class PublicSystemSettingController {

    private final SystemSettingService systemSettingService;

    @GetMapping("/general")
    public ResponseEntity<ApiResponse<PublicSettingsResponse>> getGeneralSettings() {
        return ResponseEntity.ok(ApiResponse.success(systemSettingService.getPublicSettings()));
    }
}
