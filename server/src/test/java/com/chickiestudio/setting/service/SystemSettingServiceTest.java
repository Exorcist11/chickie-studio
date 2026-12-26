package com.chickiestudio.setting.service;

import com.chickiestudio.category.entity.CategoryType;
import com.chickiestudio.setting.dto.SystemSettingsDto;
import com.chickiestudio.setting.entity.SystemSetting;
import com.chickiestudio.setting.repository.SystemSettingRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SystemSettingServiceTest {

    @Mock
    private SystemSettingRepository repository;
    @InjectMocks
    private SystemSettingService service;

    private void store(String... keyValues) {
        List<SystemSetting> settings = new java.util.ArrayList<>();
        for (int i = 0; i < keyValues.length; i += 2) {
            settings.add(SystemSetting.builder().key(keyValues[i]).value(keyValues[i + 1]).build());
        }
        when(repository.findAll()).thenReturn(settings);
    }

    @Test
    void getSettings_corruptNumber_fallsBackToDefault() {
        store(SettingKey.HOLD_DURATION_MINUTES.getKey(), "hai giờ", SettingKey.CAMERA_BUFFER_DAYS.getKey(), "3");

        assertThat(service.getSettings().holdDurationMinutes()).isEqualTo(120);
        assertThat(service.getBufferDays(CategoryType.CAMERA)).isEqualTo(3);
        assertThat(service.getBufferDays(CategoryType.PHOTOGRAPHY)).isEqualTo(3);
        assertThat(service.getBufferDays(null)).isEqualTo(1);
    }

    @Test
    void updateSettings_nullText_storedAsEmptyAndCacheRefreshed() {
        SystemSettingsDto current = service.getSettings();
        SystemSettingsDto updated = service.updateSettings(SystemSettingsDto.builder().shopName(" Tiệm Mới ")
                .clothingBufferDays(2).cameraBufferDays(1).maxRentalDays(7).defaultDepositRatePercent(50).holdDurationMinutes(60).build(), "admin");

        assertThat(current.shopName()).isEqualTo("Chickie Studio");
        assertThat(updated.shopName()).isEqualTo("Tiệm Mới");
        assertThat(updated.hotline()).isEmpty();
        service.getSettings();
        verify(repository, times(2)).findAll();
    }

    @ParameterizedTest
    @CsvSource({"970407,1900,CHICKIE,true", "'',1900,CHICKIE,false", "970407,'',CHICKIE,false", "970407,1900,' ',false"})
    void isBankTransferConfigured_requiresEveryField(String bin, String number, String name, boolean expected) {
        store(SettingKey.BANK_BIN.getKey(), bin, SettingKey.BANK_ACCOUNT_NUMBER.getKey(), number, SettingKey.BANK_ACCOUNT_NAME.getKey(), name);

        assertThat(service.isBankTransferConfigured()).isEqualTo(expected);
    }

    @Test
    void getPublicSettings_vnpayEnabledOnlyWithBothCredentials() {
        assertThat(service.getPublicSettings().vnpayEnabled()).isFalse();
        ReflectionTestUtils.setField(service, "vnpayTmnCode", "CODE");
        assertThat(service.getPublicSettings().vnpayEnabled()).isFalse();
        ReflectionTestUtils.setField(service, "vnpayHashSecret", "key");
        assertThat(service.getPublicSettings().vnpayEnabled()).isTrue();
        assertThat(Arrays.stream(service.getPublicSettings().getClass().getRecordComponents()).map(java.lang.reflect.RecordComponent::getName))
                .noneMatch(name -> name.contains("Account"));
    }
}
