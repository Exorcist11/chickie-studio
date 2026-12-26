package com.chickiestudio.combo.controller;

import com.chickiestudio.combo.dto.ComboRequest;
import com.chickiestudio.combo.dto.ComboResponse;
import com.chickiestudio.combo.service.ComboService;
import com.chickiestudio.common.dto.ApiResponse;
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
@RequestMapping("/api/admin/combos")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminComboController {

    private final ComboService comboService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<List<ComboResponse>>> getCombos() {
        return ResponseEntity.ok(ApiResponse.success(comboService.getAllCombos()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ComboResponse>> createCombo(@Valid @RequestBody ComboRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo gói combo thành công", comboService.createCombo(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ComboResponse>> updateCombo(@PathVariable Long id, @Valid @RequestBody ComboRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật gói combo thành công", comboService.updateCombo(id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCombo(@PathVariable Long id) {
        comboService.deleteCombo(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa gói combo thành công", null));
    }
}
