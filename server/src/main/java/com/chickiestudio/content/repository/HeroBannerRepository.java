package com.chickiestudio.content.repository;

import com.chickiestudio.content.entity.HeroBanner;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface HeroBannerRepository extends JpaRepository<HeroBanner, Long> {

    List<HeroBanner> findAllByOrderBySortOrderAscIdAsc();

    @Query("SELECT b FROM HeroBanner b WHERE b.isActive = true " +
           "AND (b.startDate IS NULL OR b.startDate <= :now) AND (b.endDate IS NULL OR b.endDate >= :now) " +
           "ORDER BY b.sortOrder ASC, b.id ASC")
    List<HeroBanner> findVisible(@Param("now") LocalDateTime now);
}
