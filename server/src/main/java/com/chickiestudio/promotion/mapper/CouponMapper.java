package com.chickiestudio.promotion.mapper;

import com.chickiestudio.promotion.dto.CouponResponse;
import com.chickiestudio.promotion.entity.Coupon;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface CouponMapper {

    CouponResponse toResponse(Coupon coupon);

    List<CouponResponse> toResponses(List<Coupon> coupons);
}
