package com.dynamolab.failure;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.config.AppConfig;
import com.dynamolab.handoff.HintedHandoffManager;
import com.dynamolab.model.Node;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class FailureDetector {
    private final ClusterManager clusterManager;
    private final AppConfig appConfig;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    // Lazy injection to avoid circular dependency
    private HintedHandoffManager hintedHandoffManager;

    private final Map<String, List<Long>> heartbeatIntervals = new ConcurrentHashMap<>();
    private final Map<String, Instant> lastSeen = new ConcurrentHashMap<>();

    public void setHintedHandoffManager(HintedHandoffManager hintedHandoffManager) {
        this.hintedHandoffManager = hintedHandoffManager;
    }

    @Scheduled(fixedDelay = 1000)
    public void checkNodes() {
        long failureTimeoutMs = appConfig.getFailure().getTimeoutMs();
        Instant now = Instant.now();

        for (Node node : clusterManager.getAllNodes()) {
            Instant last = node.getLastHeartbeat();
            if (last == null) continue;

            long silentMs = ChronoUnit.MILLIS.between(last, now);
            double phi = computePhi(node.getId(), silentMs);
            node.setPhiValue(phi);

            if (node.getStatus() == Node.NodeStatus.HEALTHY && silentMs > failureTimeoutMs * 1.5) {
                clusterManager.markNodeDead(node.getId());
                Map<String, Object> event = new HashMap<>();
                event.put("type", "NODE_DEAD");
                event.put("nodeId", node.getId());
                event.put("silentMs", silentMs);
                event.put("phi", phi);
                event.put("timestamp", now);
                eventPublisher.publishFailure(event);
            } else if (node.getStatus() == Node.NodeStatus.HEALTHY && silentMs > failureTimeoutMs) {
                clusterManager.markNodeSuspect(node.getId());
                Map<String, Object> event = new HashMap<>();
                event.put("type", "NODE_SUSPECT");
                event.put("nodeId", node.getId());
                event.put("silentMs", silentMs);
                event.put("phi", phi);
                event.put("timestamp", now);
                eventPublisher.publishFailure(event);
            }
        }
    }

    public void recordHeartbeat(String nodeId) {
        Instant now = Instant.now();
        Instant prev = lastSeen.get(nodeId);
        if (prev != null) {
            long interval = ChronoUnit.MILLIS.between(prev, now);
            heartbeatIntervals.computeIfAbsent(nodeId, k -> new ArrayList<>()).add(interval);
            List<Long> intervals = heartbeatIntervals.get(nodeId);
            if (intervals.size() > 100) intervals.remove(0);
        }
        lastSeen.put(nodeId, now);
    }

    private double computePhi(String nodeId, long silentMs) {
        List<Long> intervals = heartbeatIntervals.get(nodeId);
        if (intervals == null || intervals.isEmpty()) {
            return silentMs / (double) appConfig.getFailure().getTimeoutMs() * 8;
        }
        double mean = intervals.stream().mapToLong(Long::longValue).average().orElse(1000);
        double stddev = Math.sqrt(intervals.stream()
                .mapToDouble(v -> Math.pow(v - mean, 2)).average().orElse(1000));
        if (stddev < 1) stddev = 1;
        return silentMs / (mean + stddev);
    }
}
