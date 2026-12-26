package com.chickiestudio.laundry.dto;

public record LaundrySummaryResponse(long inLaundry, long inMaintenance, long urgent, long completedThisWeek) {
}
