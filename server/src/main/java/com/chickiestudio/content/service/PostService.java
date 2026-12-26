package com.chickiestudio.content.service;

import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.content.dto.PostDetailResponse;
import com.chickiestudio.content.dto.PostRequest;
import com.chickiestudio.content.dto.PostSummaryResponse;
import com.chickiestudio.content.entity.Post;
import com.chickiestudio.content.entity.PostStatus;
import com.chickiestudio.content.mapper.ContentMapper;
import com.chickiestudio.content.repository.PostRepository;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductStatus;
import com.chickiestudio.product.mapper.ProductMapper;
import com.chickiestudio.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Quản lý và hiển thị bài viết blog (CNT-004). */
@Service
@RequiredArgsConstructor
public class PostService {

    private final PostRepository postRepository;
    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final ContentMapper contentMapper;

    @Transactional(readOnly = true)
    public Page<PostSummaryResponse> getPublishedPosts(Pageable pageable) {
        return postRepository.search(PostStatus.PUBLISHED, null, pageable).map(contentMapper::toPostSummary);
    }

    @Transactional
    public PostDetailResponse readPublishedPost(String slug) {
        Post post = postRepository.findBySlugAndStatus(slug, PostStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết"));
        postRepository.incrementViews(post.getId());
        List<Product> products = post.getProducts().stream()
                .filter(product -> product.getStatus() == ProductStatus.ACTIVE).toList();
        return toDetail(post, products);
    }

    @Transactional(readOnly = true)
    public Page<PostSummaryResponse> getPosts(PostStatus status, String search, Pageable pageable) {
        String keyword = search == null || search.isBlank() ? null : search.trim();
        return postRepository.search(status, keyword, pageable).map(contentMapper::toPostSummary);
    }

    @Transactional(readOnly = true)
    public PostDetailResponse getPost(Long id) {
        Post post = getEntity(id);
        return toDetail(post, List.copyOf(post.getProducts()));
    }

    @Transactional
    public PostDetailResponse createPost(PostRequest request, String username) {
        Post post = new Post();
        post.setAuthorName(username);
        post.setSlug(ContentSlugs.resolve(request.slug(), request.title(), postRepository::existsBySlug));
        return save(post, request);
    }

    @Transactional
    public PostDetailResponse updatePost(Long id, PostRequest request) {
        Post post = getEntity(id);
        post.setSlug(ContentSlugs.resolve(request.slug(), request.title(),
                slug -> postRepository.existsBySlugAndIdNot(slug, id)));
        return save(post, request);
    }

    @Transactional
    public void deletePost(Long id) {
        postRepository.delete(getEntity(id));
    }

    private PostDetailResponse save(Post post, PostRequest request) {
        Set<Long> productIds = request.productIds() == null ? Set.of() : new LinkedHashSet<>(request.productIds());
        List<Product> products = productRepository.findAllById(productIds);
        if (products.size() != productIds.size()) {
            throw new BadRequestException("Có sản phẩm gắn trong bài viết không tồn tại");
        }
        post.setTitle(request.title().trim());
        post.setThumbnailUrl(request.thumbnailUrl());
        post.setSummary(request.summary().trim());
        post.setContent(request.content());
        post.setStatus(request.status());
        post.setProducts(new LinkedHashSet<>(products));
        return toDetail(postRepository.save(post), products);
    }

    private PostDetailResponse toDetail(Post post, List<Product> products) {
        return new PostDetailResponse(contentMapper.toPostSummary(post), post.getContent(), productMapper.toListResponseList(products));
    }

    private Post getEntity(Long id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết với ID: " + id));
    }
}
