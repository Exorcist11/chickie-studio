package com.chickiestudio.setting.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.common.util.SecurityUtils;
import com.chickiestudio.setting.dto.SystemSettingsDto;
import com.chickiestudio.setting.service.SystemSettingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/system-settings")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminSystemSettingController {

    private final SystemSettingService systemSettingService;

    @GetMapping
    public ResponseEntity<ApiResponse<SystemSettingsDto>> getSettings() {
        return ResponseEntity.ok(ApiResponse.success(systemSettingService.getSettings()));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<SystemSettingsDto>> updateSettings(@Valid @RequestBody SystemSettingsDto request) {
        SystemSettingsDto updated = systemSettingService.updateSettings(request, SecurityUtils.currentUsername());
        return ResponseEntity.ok(ApiResponse.success("Cập nhật cấu hình hệ thống thành công", updated));
    }
}
