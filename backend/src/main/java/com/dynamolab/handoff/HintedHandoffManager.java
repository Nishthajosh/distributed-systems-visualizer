package com.dynamolab.handoff;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.model.Node;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class HintedHandoffManager {
    private final ClusterManager clusterManager;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    // nodeId -> list of hints (key-value pairs)
    private final Map<String, List<Hint>> hintStore = new ConcurrentHashMap<>();

    public void storeHint(String targetNodeId, String coordinatorNodeId, String key, VersionedValue value) {
        Hint hint = new Hint(UUID.randomUUID().toString(), targetNodeId, coordinatorNodeId, key, value, Instant.now());
        hintStore.computeIfAbsent(targetNodeId, k -> new ArrayList<>()).add(hint);

        Map<String, Object> event = new HashMap<>();
        event.put("type", "HINT_STORED");
        event.put("targetNodeId", targetNodeId);
        event.put("coordinatorNodeId", coordinatorNodeId);
        event.put("key", key);
        event.put("hintCount", hintStore.get(targetNodeId).size());
        event.put("timestamp", Instant.now());
        eventPublisher.publishHintedHandoff(event);

        eventBus.publish("HINTED_HANDOFF", "INFO",
                "Hint stored for node " + targetNodeId + " key '" + key + "'", coordinatorNodeId, key, null);
    }

    public void deliverHints(String nodeId) {
        List<Hint> hints = hintStore.remove(nodeId);
        if (hints == null || hints.isEmpty()) return;

        Optional<Node> nodeOpt = clusterManager.getNode(nodeId);
        if (nodeOpt.isEmpty()) return;
        Node node = nodeOpt.get();

        for (Hint hint : hints) {
            node.getStorage().put(hint.key(), hint.value());
            node.setKeysStored(node.getStorage().size());

            Map<String, Object> event = new HashMap<>();
            event.put("type", "HINT_DELIVERED");
            event.put("targetNodeId", nodeId);
            event.put("key", hint.key());
            event.put("storedAt", hint.storedAt());
            event.put("deliveredAt", Instant.now());
            eventPublisher.publishHintedHandoff(event);
        }

        eventBus.publish("HINTED_HANDOFF", "INFO",
                "Delivered " + hints.size() + " hints to recovered node " + nodeId, nodeId);
    }

    public Map<String, List<Hint>> getHintStore() {
        return Collections.unmodifiableMap(hintStore);
    }

    public long getTotalHintCount() {
        return hintStore.values().stream().mapToLong(List::size).sum();
    }

    public record Hint(String id, String targetNodeId, String coordinatorNodeId, String key, VersionedValue value, Instant storedAt) {}
}
