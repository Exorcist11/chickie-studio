package com.chickiestudio.content.entity;

import com.chickiestudio.common.converter.JsonListConverter;
import jakarta.persistence.Converter;

@Converter
public class HotspotListConverter extends JsonListConverter<Hotspot> {

    public HotspotListConverter() {
        super(Hotspot.class);
    }
}
