package com.chickiestudio.fitting.entity;

public enum FittingStatus {
    CONFIRMED,
    ARRIVED,
    COMPLETED,
    CANCELLED;

    public boolean canTransitionTo(FittingStatus target) {
        return switch (this) {
            case CONFIRMED -> target == ARRIVED || target == CANCELLED;
            case ARRIVED -> target == COMPLETED || target == CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };
    }
}
