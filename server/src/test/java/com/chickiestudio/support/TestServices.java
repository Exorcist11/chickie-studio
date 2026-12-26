package com.chickiestudio.support;

import com.chickiestudio.setting.repository.SystemSettingRepository;
import com.chickiestudio.setting.service.SystemSettingService;
import org.mockito.Mockito;

/** Dựng service thật dùng chung cho các unit test. */
public final class TestServices {

    private TestServices() {
    }

    /** Cấu hình mặc định: đệm trang phục 1 ngày, máy ảnh 0 ngày, giữ chỗ 120 phút. */
    public static SystemSettingService defaultSettings() {
        return new SystemSettingService(Mockito.mock(SystemSettingRepository.class));
    }
}
