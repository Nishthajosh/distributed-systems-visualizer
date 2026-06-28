package com.dynamolab.api;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.conflict.ConflictDetector;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.metrics.MetricsCollector;
import com.dynamolab.model.Node;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.quorum.QuorumManager;
import com.dynamolab.repair.ReadRepairService;
import com.dynamolab.replication.ReplicaManager;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.vectorclock.VectorClockEngine;
import com.dynamolab.wal.WALManager;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/kv")
@Slf4j
@RequiredArgsConstructor
public class KvController {
    private final ClusterManager clusterManager;
    private final ConsistentHashRing ring;
    private final QuorumManager quorumManager;
    private final ReplicaManager replicaManager;
    private final ReadRepairService readRepairService;
    private final MetricsCollector metricsCollector;
    private final ConflictDetector conflictDetector;
    private final WALManager walManager;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    @PostMapping
    public ResponseEntity<?> put(@RequestBody KvRequest request) {
        long start = System.currentTimeMillis();
        String coordinatorId = request.nodeId() != null ? request.nodeId() : getCoordinator(request.key());

        try {
            // Find primary node
            Optional<Node> primaryOpt = ring.getNode(request.key());
            if (primaryOpt.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "No nodes available"));
            }
            Node primary = primaryOpt.get();

            // Apply write via quorum
            // Build versioned value on primary
            VersionedValue existing = primary.getStorage().get(request.key());
            Map<String, Long> clock = existing != null ? existing.getVectorClock() : new HashMap<>();
            clock = incrementClock(clock, coordinatorId);
            long version = existing != null ? existing.getVersion() + 1 : 1;

            VersionedValue vv = VersionedValue.builder()
                    .key(request.key())
                    .value(request.value())
                    .vectorClock(clock)
                    .timestamp(Instant.now())
                    .nodeId(coordinatorId)
                    .version(version)
                    .build();

            // Check for conflicts
            if (existing != null) {
                conflictDetector.detect(request.key(), existing, vv);
            }

            // Log to WAL
            walManager.logWrite(coordinatorId, request.key(), request.value(), clock);

            // Quorum write
            QuorumManager.QuorumResult result = quorumManager.writeQuorum(request.key(), vv, coordinatorId);

            // Async replication
            replicaManager.replicateAsync(request.key(), vv, primary.getId());

            long latency = System.currentTimeMillis() - start;
            metricsCollector.recordWrite(latency);

            // Publish request event
            Map<String, Object> reqEvent = new HashMap<>();
            reqEvent.put("type", "WRITE");
            reqEvent.put("key", request.key());
            reqEvent.put("coordinator", coordinatorId);
            reqEvent.put("primary", primary.getId());
            reqEvent.put("success", result.success());
            reqEvent.put("latencyMs", latency);
            reqEvent.put("timestamp", Instant.now());
            eventPublisher.publishRequest(reqEvent);

            eventBus.publish("WRITE", "INFO",
                    "PUT key '" + request.key() + "' success=" + result.success(), coordinatorId, request.key(), null);

            if (result.success()) {
                return ResponseEntity.ok(Map.of(
                        "key", request.key(),
                        "value", request.value(),
                        "vectorClock", vv.getVectorClock(),
                        "version", vv.getVersion(),
                        "latencyMs", latency,
                        "quorum", Map.of("acks", result.acks(), "required", result.required())
                ));
            } else {
                return ResponseEntity.status(503).body(Map.of(
                        "error", "Quorum not met",
                        "acks", result.acks(),
                        "required", result.required()
                ));
            }
        } catch (Exception e) {
            log.error("Put failed for key {}", request.key(), e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{key}")
    public ResponseEntity<?> get(@PathVariable String key) {
        long start = System.currentTimeMillis();
        try {
            QuorumManager.QuorumReadResult result = quorumManager.readQuorum(key);

            if (!result.success() || result.values().isEmpty()) {
                // Check if any replica has the key
                List<Node> successors = ring.getSuccessors(key, 3);
                for (Node n : successors) {
                    VersionedValue vv = n.getStorage().get(key);
                    if (vv != null && !vv.isDeleted()) {
                        long latency = System.currentTimeMillis() - start;
                        metricsCollector.recordRead(latency);
                        return ResponseEntity.ok(vv);
                    }
                }
                return ResponseEntity.notFound().build();
            }

            // Find most recent value
            VersionedValue best = result.values().stream()
                    .max(Comparator.comparing(VersionedValue::getVersion))
                    .orElse(null);

            if (best == null || best.isDeleted()) {
                return ResponseEntity.notFound().build();
            }

            // Trigger read repair in background
            List<Node> replicas = ring.getSuccessors(key, 3);
            readRepairService.repairIfStale(key, best, replicas);

            long latency = System.currentTimeMillis() - start;
            metricsCollector.recordRead(latency);

            eventBus.publish("READ", "INFO",
                    "GET key '" + key + "' found=" + (best != null), null, key, null);

            return ResponseEntity.ok(best);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{key}")
    public ResponseEntity<?> delete(@PathVariable String key,
                                     @RequestParam(required = false) String nodeId) {
        String coordinatorId = nodeId != null ? nodeId : getCoordinator(key);
        try {
            List<Node> successors = ring.getSuccessors(key, 3);
            for (Node n : successors) {
                n.getStorage().remove(key);
            }
            walManager.logDelete(coordinatorId, key);
            eventBus.publish("DELETE", "INFO", "DELETE key '" + key + "'", coordinatorId, key, null);
            return ResponseEntity.ok(Map.of("deleted", key));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAll() {
        try {
            Map<String, VersionedValue> allData = new HashMap<>();
            for (Node node : clusterManager.getHealthyNodes()) {
                node.getStorage().forEach((k, v) -> {
                    if (!v.isDeleted()) {
                        allData.merge(k, v, (existing, incoming) ->
                                incoming.getVersion() > existing.getVersion() ? incoming : existing);
                    }
                });
            }
            return ResponseEntity.ok(Map.of("items", allData.values(), "count", allData.size()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    private String getCoordinator(String key) {
        return ring.getNode(key).map(Node::getId).orElse("N1");
    }

    private Map<String, Long> incrementClock(Map<String, Long> clock, String nodeId) {
        Map<String, Long> newClock = new HashMap<>(clock);
        newClock.merge(nodeId, 1L, Long::sum);
        return newClock;
    }

    public record KvRequest(String key, String value, String nodeId) {}
}
