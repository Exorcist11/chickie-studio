package com.chickiestudio.content.mapper;

import com.chickiestudio.content.dto.BannerRequest;
import com.chickiestudio.content.dto.BannerResponse;
import com.chickiestudio.content.dto.PostSummaryResponse;
import com.chickiestudio.content.dto.ReviewResponse;
import com.chickiestudio.content.entity.HeroBanner;
import com.chickiestudio.content.entity.Post;
import com.chickiestudio.content.entity.Review;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface ContentMapper {

    PostSummaryResponse toPostSummary(Post post);

    ReviewResponse toReviewResponse(Review review);

    BannerResponse toBannerResponse(HeroBanner banner);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "sortOrder", defaultValue = "0")
    @Mapping(target = "isActive", defaultValue = "true")
    void updateBanner(@MappingTarget HeroBanner banner, BannerRequest request);
}
