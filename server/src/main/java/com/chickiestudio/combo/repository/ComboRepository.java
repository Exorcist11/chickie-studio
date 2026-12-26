package com.chickiestudio.combo.repository;

import com.chickiestudio.combo.entity.Combo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ComboRepository extends JpaRepository<Combo, Long> {

    List<Combo> findAllByOrderByCreatedAtDesc();

    List<Combo> findByIsActiveTrueOrderByCreatedAtDesc();

    Optional<Combo> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);
}
