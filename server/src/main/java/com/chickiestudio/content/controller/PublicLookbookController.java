package com.chickiestudio.content.controller;

import com.chickiestudio.common.dto.ApiResponse;
import com.chickiestudio.content.dto.LookbookResponse;
import com.chickiestudio.content.service.LookbookService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public/lookbooks")
@RequiredArgsConstructor
public class PublicLookbookController {

    private final LookbookService lookbookService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<LookbookResponse>>> getLookbooks() {
        return ResponseEntity.ok(ApiResponse.success(lookbookService.getPublicLookbooks()));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<ApiResponse<LookbookResponse>> getLookbook(@PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.success(lookbookService.getPublicLookbook(slug)));
    }
}
