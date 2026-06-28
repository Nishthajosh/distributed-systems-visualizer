package com.dynamolab.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class VersionedValue {
    private String key;
    private String value;
    @Builder.Default
    private Map<String, Long> vectorClock = new HashMap<>();
    private Instant timestamp;
    private String nodeId;
    private long version;
    private boolean deleted;
}
