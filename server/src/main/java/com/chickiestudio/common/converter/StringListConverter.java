package com.chickiestudio.common.converter;

import jakarta.persistence.Converter;

/** Lưu danh sách chuỗi (URL ảnh) dưới dạng JSON. */
@Converter
public class StringListConverter extends JsonListConverter<String> {
    public StringListConverter() {
        super(String.class);
    }
}
