package com.chickiestudio.setting.service;

import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.setting.dto.PublicSettingsResponse;
import com.chickiestudio.setting.dto.SystemSettingsDto;
import com.chickiestudio.setting.entity.SystemSetting;
import com.chickiestudio.setting.repository.SystemSettingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Đọc / ghi cấu hình hệ thống, có bộ nhớ đệm trong tiến trình (SET-001 BR-02). */
@Slf4j
@Service
@RequiredArgsConstructor
public class SystemSettingService {

    private final SystemSettingRepository systemSettingRepository;

    @Value("${chickie.payment.vnpay.tmn-code:}")
    private String vnpayTmnCode;

    @Value("${chickie.payment.vnpay.hash-secret:}")
    private String vnpayHashSecret;

    private volatile SystemSettingsDto cachedSettings;

    @Transactional(readOnly = true)
    public SystemSettingsDto getSettings() {
        SystemSettingsDto settings = cachedSettings;
        if (settings == null) {
            settings = toDto(loadValues());
            cachedSettings = settings;
        }
        return settings;
    }

    @Transactional
    public SystemSettingsDto updateSettings(SystemSettingsDto request, String username) {
        List<SystemSetting> settings = new ArrayList<>();
        toValues(request).forEach((key, value) -> settings.add(SystemSetting.builder()
                .key(key.getKey())
                .value(value)
                .dataType(key.getDataType())
                .description(key.getDescription())
                .updatedBy(username)
                .build()));
        systemSettingRepository.saveAll(settings);
        evictCacheAfterCommit();
        log.info("{} đã cập nhật cấu hình hệ thống", username);
        return toDto(toValues(request));
    }

    public PublicSettingsResponse getPublicSettings() {
        SystemSettingsDto settings = getSettings();
        return PublicSettingsResponse.builder()
                .shopName(settings.shopName())
                .hotline(settings.hotline())
                .complaintHotline(settings.complaintHotline())
                .zaloPhone(settings.zaloPhone())
                .facebookUrl(settings.facebookUrl())
                .address(settings.address())
                .openHours(settings.openHours())
                .maxRentalDays(settings.maxRentalDays())
                .defaultDepositRatePercent(settings.defaultDepositRatePercent())
                .holdDurationMinutes(settings.holdDurationMinutes())
                .announcementText(settings.announcementText())
                .announcementLink(settings.announcementLink())
                .bankTransferEnabled(isBankTransferConfigured())
                .vnpayEnabled(hasText(vnpayTmnCode) && hasText(vnpayHashSecret))
                .build();
    }

    /** Máy ảnh và dịch vụ chụp dùng ngày đệm thiết bị; các loại còn lại cần thời gian giặt ủi (BOK-002). */
    public int getBufferDays(CategoryType categoryType) {
        SystemSettingsDto settings = getSettings();
        boolean isEquipment = categoryType == CategoryType.CAMERA || categoryType == CategoryType.PHOTOGRAPHY;
        return isEquipment ? settings.cameraBufferDays() : settings.clothingBufferDays();
    }

    public boolean isBankTransferConfigured() {
        SystemSettingsDto settings = getSettings();
        return hasText(settings.bankBin()) && hasText(settings.bankAccountNumber()) && hasText(settings.bankAccountName());
    }

    private void evictCacheAfterCommit() {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            cachedSettings = null;
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                cachedSettings = null;
            }
        });
    }

    private Map<SettingKey, String> loadValues() {
        Map<String, String> stored = new HashMap<>();
        systemSettingRepository.findAll().forEach(setting -> stored.put(setting.getKey(), setting.getValue()));
        Map<SettingKey, String> values = new EnumMap<>(SettingKey.class);
        for (SettingKey key : SettingKey.values()) {
            values.put(key, stored.getOrDefault(key.getKey(), key.getDefaultValue()));
        }
        return values;
    }

    private Map<SettingKey, String> toValues(SystemSettingsDto dto) {
        Map<SettingKey, String> values = new EnumMap<>(SettingKey.class);
        values.put(SettingKey.SHOP_NAME, trim(dto.shopName()));
        values.put(SettingKey.SHOP_HOTLINE, trim(dto.hotline()));
        values.put(SettingKey.SHOP_COMPLAINT_HOTLINE, trim(dto.complaintHotline()));
        values.put(SettingKey.SHOP_ZALO, trim(dto.zaloPhone()));
        values.put(SettingKey.SHOP_FACEBOOK, trim(dto.facebookUrl()));
        values.put(SettingKey.SHOP_ADDRESS, trim(dto.address()));
        values.put(SettingKey.SHOP_OPEN_HOURS, trim(dto.openHours()));
        values.put(SettingKey.CLOTHING_BUFFER_DAYS, String.valueOf(dto.clothingBufferDays()));
        values.put(SettingKey.CAMERA_BUFFER_DAYS, String.valueOf(dto.cameraBufferDays()));
        values.put(SettingKey.MAX_RENTAL_DAYS, String.valueOf(dto.maxRentalDays()));
        values.put(SettingKey.DEPOSIT_RATE_PERCENT, String.valueOf(dto.defaultDepositRatePercent()));
        values.put(SettingKey.HOLD_DURATION_MINUTES, String.valueOf(dto.holdDurationMinutes()));
        values.put(SettingKey.BANK_BIN, trim(dto.bankBin()));
        values.put(SettingKey.BANK_CODE, trim(dto.bankCode()));
        values.put(SettingKey.BANK_NAME, trim(dto.bankName()));
        values.put(SettingKey.BANK_ACCOUNT_NUMBER, trim(dto.bankAccountNumber()));
        values.put(SettingKey.BANK_ACCOUNT_NAME, trim(dto.bankAccountName()));
        values.put(SettingKey.MAIL_SENDER_NAME, trim(dto.mailSenderName()));
        values.put(SettingKey.MAIL_SENDER_EMAIL, trim(dto.mailSenderEmail()));
        values.put(SettingKey.ANNOUNCEMENT_TEXT, trim(dto.announcementText()));
        values.put(SettingKey.ANNOUNCEMENT_LINK, trim(dto.announcementLink()));
        return values;
    }

    private SystemSettingsDto toDto(Map<SettingKey, String> values) {
        return SystemSettingsDto.builder()
                .shopName(values.get(SettingKey.SHOP_NAME))
                .hotline(values.get(SettingKey.SHOP_HOTLINE))
                .complaintHotline(values.get(SettingKey.SHOP_COMPLAINT_HOTLINE))
                .zaloPhone(values.get(SettingKey.SHOP_ZALO))
                .facebookUrl(values.get(SettingKey.SHOP_FACEBOOK))
                .address(values.get(SettingKey.SHOP_ADDRESS))
                .openHours(values.get(SettingKey.SHOP_OPEN_HOURS))
                .clothingBufferDays(parseInt(values, SettingKey.CLOTHING_BUFFER_DAYS))
                .cameraBufferDays(parseInt(values, SettingKey.CAMERA_BUFFER_DAYS))
                .maxRentalDays(parseInt(values, SettingKey.MAX_RENTAL_DAYS))
                .defaultDepositRatePercent(parseInt(values, SettingKey.DEPOSIT_RATE_PERCENT))
                .holdDurationMinutes(parseInt(values, SettingKey.HOLD_DURATION_MINUTES))
                .bankBin(values.get(SettingKey.BANK_BIN))
                .bankCode(values.get(SettingKey.BANK_CODE))
                .bankName(values.get(SettingKey.BANK_NAME))
                .bankAccountNumber(values.get(SettingKey.BANK_ACCOUNT_NUMBER))
                .bankAccountName(values.get(SettingKey.BANK_ACCOUNT_NAME))
                .mailSenderName(values.get(SettingKey.MAIL_SENDER_NAME))
                .mailSenderEmail(values.get(SettingKey.MAIL_SENDER_EMAIL))
                .announcementText(values.get(SettingKey.ANNOUNCEMENT_TEXT))
                .announcementLink(values.get(SettingKey.ANNOUNCEMENT_LINK))
                .build();
    }

    private int parseInt(Map<SettingKey, String> values, SettingKey key) {
        try {
            return Integer.parseInt(values.get(key).trim());
        } catch (NumberFormatException e) {
            log.warn("Cấu hình {} không phải số, dùng giá trị mặc định {}", key.getKey(), key.getDefaultValue());
            return Integer.parseInt(key.getDefaultValue());
        }
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
