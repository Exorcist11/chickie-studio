package com.chickiestudio.payment.service;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

class VietQrServiceTest {

    @Test
    void crc16_standardCheckString_matchesPublishedValue() {
        assertThat(VietQrService.crc16("123456789")).isEqualTo(0x29B1);
    }

    @Test
    void buildPayload_validInput_hasNapasFieldsAndValidChecksum() {
        String payload = VietQrService.buildPayload("970407", "1900000000", new BigDecimal("1000000"), "CHICKIE BK1 4321");

        assertThat(payload).startsWith("000201010212").contains("0010A000000727", "0006970407", "01101900000000",
                "0208QRIBFTTA", "5303704", "54071000000", "5802VN", "0816CHICKIE BK1 4321");
        String body = payload.substring(0, payload.length() - 4);
        assertThat(payload).endsWith(String.format("%04X", VietQrService.crc16(body)));
        assertThat(payload.getBytes(StandardCharsets.US_ASCII)).hasSize(payload.length());
    }
}
