package com.dynamolab.replication;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.config.AppConfig;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReplicaManager {
    private final ConsistentHashRing ring;
    private final ClusterManager clusterManager;
    private final AppConfig appConfig;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    private final AtomicLong replicationCount = new AtomicLong(0);
    private volatile double avgReplicationLagMs = 0;

    @Async
    public void replicateAsync(String key, VersionedValue value, String sourceNodeId) {
        List<Node> successors = ring.getSuccessors(key, appConfig.getReplication().getFactor());
        for (Node target : successors) {
            if (!target.getId().equals(sourceNodeId) && target.getStatus() == Node.NodeStatus.HEALTHY) {
                replicateToNode(key, value, sourceNodeId, target);
            }
        }
    }

    private void replicateToNode(String key, VersionedValue value, String sourceId, Node target) {
        long start = System.currentTimeMillis();
        try {
            long delay = appConfig.getReplication().getDelayMs();
            if (delay > 0) {
                Thread.sleep(delay);
            }
            // Simulate replication
            target.getStorage().put(key, value);
            target.setKeysStored(target.getStorage().size());

            long latency = System.currentTimeMillis() - start;
            avgReplicationLagMs = avgReplicationLagMs * 0.9 + latency * 0.1;
            replicationCount.incrementAndGet();

            Map<String, Object> event = new HashMap<>();
            event.put("type", "REPLICATED");
            event.put("source", sourceId);
            event.put("target", target.getId());
            event.put("key", key);
            event.put("latencyMs", latency);
            event.put("timestamp", Instant.now());
            eventPublisher.publishReplication(event);

            eventBus.publish("REPLICATION", "INFO",
                    "Replicated key '" + key + "' to " + target.getId(), sourceId, key, null);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.error("Replication failed for key {} to node {}", key, target.getId(), e);
            eventBus.publish("REPLICATION", "ERROR",
                    "Replication failed for key '" + key + "' to " + target.getId(), sourceId, key, null);
        }
    }

    public double getAvgReplicationLagMs() {
        return avgReplicationLagMs;
    }

    public long getReplicationCount() {
        return replicationCount.get();
    }
}
