package com.chickiestudio.customer.dto;

import java.math.BigDecimal;

/** Thống kê từ các đơn COMPLETED của khách (CUS-001 BR-02). */
public interface CustomerSpendingStats {
    Long getCustomerId();

    Long getTotalOrders();

    BigDecimal getTotalSpent();
}
