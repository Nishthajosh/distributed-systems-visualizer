package com.dynamolab.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ConflictEntry {
    private String id;
    private String key;
    private List<VersionedValue> conflictingVersions;
    private Instant detectedAt;
    private String status; // UNRESOLVED, RESOLVED
    private String resolvedValue;
    private String resolveStrategy;
}
