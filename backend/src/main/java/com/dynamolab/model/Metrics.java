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
public class Metrics {
    private Instant timestamp;
    private int activeNodes;
    private int failedNodes;
    private long keysStored;
    private double replicationLagMs;
    private double readLatencyMs;
    private double writeLatencyMs;
    private double throughputRps;
    private double quorumSuccessRate;
    private long readRepairCount;
    private long hintedHandoffCount;
    private Map<String, NodeMetrics> perNode;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class NodeMetrics {
        private String nodeId;
        private double cpuSimPct;
        private double memorySimPct;
        private long keysStored;
        private double replicationLagMs;
        private long requestsHandled;
        private String status;
    }
}
