package com.chickiestudio.payment.mapper;

import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.entity.BookingDamage;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

/**
 * MapStruct mapper chuyển đổi giữa BookingDamage entity và DamageResponse DTO (PAY-003).
 */
@Mapper(componentModel = "spring")
public interface DamageMapper {

    @Mapping(target = "bookingId", source = "booking.id")
    @Mapping(target = "bookingCode", source = "booking.bookingCode")
    @Mapping(target = "bookingItemId", source = "bookingItem.id")
    @Mapping(target = "itemCode", source = "bookingItem.productItem.itemCode")
    @Mapping(target = "productName", source = "bookingItem.variant.product.name")
    @Mapping(target = "variantSize", source = "bookingItem.variant.size")
    @Mapping(target = "variantColor", source = "bookingItem.variant.color")
    DamageResponse toResponse(BookingDamage damage);

    List<DamageResponse> toResponseList(List<BookingDamage> damages);
}
