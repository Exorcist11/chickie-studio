package com.chickiestudio.content.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.content.dto.LookbookItemRequest;
import com.chickiestudio.content.dto.LookbookRequest;
import com.chickiestudio.content.dto.LookbookResponse;
import com.chickiestudio.content.service.LookbookService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/lookbooks")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminLookbookController {

    private final LookbookService lookbookService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<LookbookResponse>>> getLookbooks() {
        return ResponseEntity.ok(ApiResponse.success(lookbookService.getLookbooks()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<LookbookResponse>> getLookbook(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(lookbookService.getLookbook(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<LookbookResponse>> createLookbook(@Valid @RequestBody LookbookRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Tạo bộ sưu tập thành công", lookbookService.createLookbook(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<LookbookResponse>> updateLookbook(@PathVariable Long id, @Valid @RequestBody LookbookRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật bộ sưu tập thành công", lookbookService.updateLookbook(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteLookbook(@PathVariable Long id) {
        lookbookService.deleteLookbook(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa bộ sưu tập thành công", null));
    }

    @PostMapping("/{id}/items")
    public ResponseEntity<ApiResponse<LookbookResponse>> addItem(@PathVariable Long id, @Valid @RequestBody LookbookItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Thêm ảnh thành công", lookbookService.addItem(id, request)));
    }

    @PutMapping("/{id}/items/{itemId}")
    public ResponseEntity<ApiResponse<LookbookResponse>> updateItem(
            @PathVariable Long id, @PathVariable Long itemId, @Valid @RequestBody LookbookItemRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật ảnh thành công", lookbookService.updateItem(id, itemId, request)));
    }

    @DeleteMapping("/{id}/items/{itemId}")
    public ResponseEntity<ApiResponse<LookbookResponse>> deleteItem(@PathVariable Long id, @PathVariable Long itemId) {
        return ResponseEntity.ok(ApiResponse.success("Xóa ảnh thành công", lookbookService.deleteItem(id, itemId)));
    }
}
