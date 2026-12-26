package com.chickiestudio.laundry.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** Phương thức xử lý đồ sau khi khách trả, kèm số ngày hẹn mặc định (CAT-008 BR-02). */
@Getter
@RequiredArgsConstructor
public enum LaundryTaskType {
    LAUNDRY_IN_HOUSE(true, false, 1),
    LAUNDRY_OUTSOURCE(true, true, 2),
    REPAIR_IN_HOUSE(false, false, 1),
    REPAIR_OUTSOURCE(false, true, 2);

    private final boolean laundry;
    private final boolean outsourced;
    private final int defaultDays;
}
