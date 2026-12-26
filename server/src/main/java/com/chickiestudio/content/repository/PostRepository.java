package com.chickiestudio.content.repository;

import com.chickiestudio.content.entity.Post;
import com.chickiestudio.content.entity.PostStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PostRepository extends JpaRepository<Post, Long> {

    @Query("SELECT p FROM Post p WHERE (:status IS NULL OR p.status = :status) " +
           "AND (:search IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Post> search(@Param("status") PostStatus status, @Param("search") String search, Pageable pageable);

    Optional<Post> findBySlugAndStatus(String slug, PostStatus status);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);

    /** Cộng trực tiếp trong cơ sở dữ liệu để không mất lượt xem khi nhiều người đọc cùng lúc. */
    @Modifying
    @Query("UPDATE Post p SET p.viewsCount = p.viewsCount + 1, p.updatedAt = p.updatedAt WHERE p.id = :id")
    void incrementViews(@Param("id") Long id);
}
