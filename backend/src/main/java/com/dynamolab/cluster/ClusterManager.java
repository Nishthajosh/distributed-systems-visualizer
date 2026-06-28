package com.dynamolab.cluster;

import com.dynamolab.config.AppConfig;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class ClusterManager {
    private final ConsistentHashRing ring;
    private final AppConfig appConfig;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    private final Map<String, Node> nodes = new ConcurrentHashMap<>();

    @EventListener(ApplicationReadyEvent.class)
    public void initialize() {
        int nodeCount = appConfig.getCluster().getNodeCount();
        for (int i = 1; i <= nodeCount; i++) {
            String nodeId = "N" + i;
            createNode(nodeId);
        }
        log.info("Cluster initialized with {} nodes", nodeCount);
        eventBus.publish("CLUSTER", "INFO", "Cluster initialized with " + nodeCount + " nodes");
    }

    public Node createNode(String nodeId) {
        Node node = Node.builder()
                .id(nodeId)
                .name("Node-" + nodeId)
                .host("localhost")
                .port(8080 + nodes.size())
                .status(Node.NodeStatus.HEALTHY)
                .joinedAt(Instant.now())
                .lastHeartbeat(Instant.now())
                .build();
        nodes.put(nodeId, node);
        ring.addNode(node);
        eventBus.publish("CLUSTER", "INFO", "Node " + nodeId + " joined cluster", nodeId);
        publishNodeChange(node, "JOINED");
        return node;
    }

    public boolean removeNode(String nodeId) {
        Node node = nodes.remove(nodeId);
        if (node != null) {
            ring.removeNode(nodeId);
            eventBus.publish("CLUSTER", "INFO", "Node " + nodeId + " removed from cluster", nodeId);
            publishNodeChange(node, "REMOVED");
            return true;
        }
        return false;
    }

    public void markNodeDead(String nodeId) {
        Node node = nodes.get(nodeId);
        if (node != null) {
            node.setStatus(Node.NodeStatus.DEAD);
            eventBus.publish("FAILURE", "WARN", "Node " + nodeId + " marked as DEAD", nodeId);
            publishNodeChange(node, "DEAD");
        }
    }

    public void markNodeSuspect(String nodeId) {
        Node node = nodes.get(nodeId);
        if (node != null) {
            node.setStatus(Node.NodeStatus.SUSPECT);
            eventBus.publish("FAILURE", "WARN", "Node " + nodeId + " marked as SUSPECT", nodeId);
            publishNodeChange(node, "SUSPECT");
        }
    }

    public void markNodeHealthy(String nodeId) {
        Node node = nodes.get(nodeId);
        if (node != null) {
            node.setStatus(Node.NodeStatus.HEALTHY);
            node.setLastHeartbeat(Instant.now());
            eventBus.publish("RECOVERY", "INFO", "Node " + nodeId + " is HEALTHY", nodeId);
            publishNodeChange(node, "HEALTHY");
        }
    }

    public Optional<Node> getNode(String nodeId) {
        return Optional.ofNullable(nodes.get(nodeId));
    }

    public List<Node> getAllNodes() {
        return new ArrayList<>(nodes.values());
    }

    public List<Node> getHealthyNodes() {
        return nodes.values().stream()
                .filter(n -> n.getStatus() == Node.NodeStatus.HEALTHY)
                .toList();
    }

    public Map<String, Node> getNodeMap() {
        return Collections.unmodifiableMap(nodes);
    }

    private void publishNodeChange(Node node, String eventType) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", eventType);
        event.put("nodeId", node.getId());
        event.put("status", node.getStatus());
        event.put("timestamp", Instant.now());
        eventPublisher.publishNodeChange(event);
    }
}
