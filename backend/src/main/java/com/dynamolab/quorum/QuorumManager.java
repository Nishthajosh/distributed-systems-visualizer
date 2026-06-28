package com.dynamolab.quorum;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.config.AppConfig;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

@Service
@Slf4j
@RequiredArgsConstructor
public class QuorumManager {
    private final ConsistentHashRing ring;
    private final AppConfig appConfig;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    private final AtomicLong totalOps = new AtomicLong(0);
    private final AtomicLong successOps = new AtomicLong(0);

    public QuorumResult writeQuorum(String key, VersionedValue value, String coordinatorNodeId) {
        int W = appConfig.getQuorum().getWrite();
        List<Node> successors = ring.getSuccessors(key, appConfig.getReplication().getFactor());

        int acks = 0;
        List<Map<String, Object>> ackEvents = new ArrayList<>();

        for (Node node : successors) {
            if (node.getStatus() == Node.NodeStatus.HEALTHY) {
                try {
                    node.getStorage().put(key, value);
                    node.setKeysStored(node.getStorage().size());
                    acks++;

                    Map<String, Object> ackEvent = new HashMap<>();
                    ackEvent.put("type", "WRITE_ACK");
                    ackEvent.put("nodeId", node.getId());
                    ackEvent.put("key", key);
                    ackEvent.put("ack", acks);
                    ackEvent.put("required", W);
                    ackEvent.put("timestamp", Instant.now());
                    ackEvents.add(ackEvent);
                    eventPublisher.publishQuorum(ackEvent);
                } catch (Exception e) {
                    log.warn("Write failed on node {}", node.getId());
                }
            }
        }

        totalOps.incrementAndGet();
        boolean success = acks >= W;
        if (success) successOps.incrementAndGet();

        eventBus.publish("QUORUM", success ? "INFO" : "WARN",
                "Write quorum " + (success ? "SUCCESS" : "FAILURE") + " for key '" + key +
                "' (" + acks + "/" + W + " acks)", coordinatorNodeId, key, null);

        return new QuorumResult(success, acks, W);
    }

    public QuorumReadResult readQuorum(String key) {
        int R = appConfig.getQuorum().getRead();
        List<Node> successors = ring.getSuccessors(key, appConfig.getReplication().getFactor());

        List<VersionedValue> values = new ArrayList<>();
        int reads = 0;

        for (Node node : successors) {
            if (node.getStatus() == Node.NodeStatus.HEALTHY) {
                VersionedValue vv = node.getStorage().get(key);
                if (vv != null) {
                    values.add(vv);
                    reads++;

                    Map<String, Object> readEvent = new HashMap<>();
                    readEvent.put("type", "READ_ACK");
                    readEvent.put("nodeId", node.getId());
                    readEvent.put("key", key);
                    readEvent.put("reads", reads);
                    readEvent.put("required", R);
                    readEvent.put("hasValue", true);
                    readEvent.put("timestamp", Instant.now());
                    eventPublisher.publishQuorum(readEvent);
                }
            }
        }

        totalOps.incrementAndGet();
        boolean success = reads >= R;
        if (success) successOps.incrementAndGet();

        return new QuorumReadResult(success, reads, R, values);
    }

    public double getSuccessRate() {
        long total = totalOps.get();
        if (total == 0) return 1.0;
        return (double) successOps.get() / total;
    }

    public record QuorumResult(boolean success, int acks, int required) {}
    public record QuorumReadResult(boolean success, int reads, int required, List<VersionedValue> values) {}
}
