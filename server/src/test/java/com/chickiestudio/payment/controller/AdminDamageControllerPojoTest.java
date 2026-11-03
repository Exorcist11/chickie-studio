package com.chickiestudio.payment.controller;

import com.chickiestudio.payment.dto.AssessDamageRequest;
import com.chickiestudio.payment.dto.DamageResponse;
import com.chickiestudio.payment.dto.VoidDamageRequest;
import com.chickiestudio.payment.service.DamageAssessmentService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminDamageControllerPojoTest {

    @Mock
    private DamageAssessmentService damageAssessmentService;

    @InjectMocks
    private AdminDamageController adminDamageController;

    @Test
    @DisplayName("AdminDamageController - Phủ các nhánh fallback username khi authentication hoặc authentication.getName() là null")
    void fallbackBranches() {
        when(damageAssessmentService.assessDamage(any(), eq("STAFF"))).thenReturn(DamageResponse.builder().build());
        adminDamageController.assessDamage(AssessDamageRequest.builder().build(), null);

        Authentication authWithNullName = mock(Authentication.class);
        when(authWithNullName.getName()).thenReturn(null);
        adminDamageController.assessDamage(AssessDamageRequest.builder().build(), authWithNullName);

        when(damageAssessmentService.voidDamage(eq(1L), any(), eq("ADMIN"))).thenReturn(DamageResponse.builder().build());
        adminDamageController.voidDamage(1L, new VoidDamageRequest("Ly do huy"), null);
        adminDamageController.voidDamage(1L, new VoidDamageRequest("Ly do huy"), authWithNullName);
    }
}
