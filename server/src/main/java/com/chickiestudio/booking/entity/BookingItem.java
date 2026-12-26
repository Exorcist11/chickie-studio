package com.chickiestudio.booking.entity;

import com.chickiestudio.common.entity.BaseEntity;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductVariant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "booking_items")
public class BookingItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id", nullable = false)
    private Booking booking;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_item_id", nullable = false)
    private ProductItem productItem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variant_id", nullable = false)
    private ProductVariant variant;

    @Column(name = "rental_start_date", nullable = false)
    private LocalDate rentalStartDate;

    @Column(name = "rental_end_date", nullable = false)
    private LocalDate rentalEndDate;

    @Column(name = "rental_price", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal rentalPrice = BigDecimal.ZERO;

    @Column(name = "deposit_price", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal depositPrice = BigDecimal.ZERO;

    /** Tên thành viên nhận món đồ trong đơn nhóm (BOK-008). */
    @Column(name = "member_name", length = 100)
    private String memberName;

    @Column(name = "member_phone", length = 20)
    private String memberPhone;
}
