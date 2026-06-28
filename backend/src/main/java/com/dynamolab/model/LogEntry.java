package com.dynamolab.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class LogEntry {
    private String id;
    private Instant timestamp;
    private String level; // INFO, WARN, ERROR, DEBUG
    private String type;  // WRITE, READ, GOSSIP, REPAIR, FAILURE, RECOVERY, REPLICATION, QUORUM, HINTED_HANDOFF, MERKLE
    private String message;
    private String nodeId;
    private String key;
    private Map<String, Object> details;
}
