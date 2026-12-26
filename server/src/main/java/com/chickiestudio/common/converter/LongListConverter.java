package com.chickiestudio.common.converter;

import jakarta.persistence.Converter;

/** Lưu danh sách ID dưới dạng JSON. */
@Converter
public class LongListConverter extends JsonListConverter<Long> {
    public LongListConverter() {
        super(Long.class);
    }
}
