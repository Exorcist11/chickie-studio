package com.chickiestudio.content.repository;

import com.chickiestudio.content.entity.Lookbook;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LookbookRepository extends JpaRepository<Lookbook, Long> {

    List<Lookbook> findAllByOrderByCreatedAtDesc();

    List<Lookbook> findByIsActiveTrueOrderByCreatedAtDesc();

    Optional<Lookbook> findBySlugAndIsActiveTrue(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);
}
