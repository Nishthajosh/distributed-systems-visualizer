package com.dynamolab.simulation;

import com.dynamolab.api.KvController;
import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.config.AppConfig;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
@Slf4j
@RequiredArgsConstructor
public class SimulationService {
    private final ClusterManager clusterManager;
    private final AppConfig appConfig;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;
    private final KvController kvController;
    private final ConsistentHashRing ring;

    private final AtomicBoolean running = new AtomicBoolean(false);

    @Async
    public void executeCommand(String type, Map<String, Object> params) {
        try {
            switch (type) {
                case "GENERATE_TRAFFIC" -> generateTraffic(params);
                case "CONCURRENT_WRITES" -> concurrentWrites(params);
                case "KILL_NODE" -> killNode(params);
                case "RESTART_NODE" -> restartNode(params);
                case "ADD_NODE" -> addNode(params);
                case "REMOVE_NODE" -> removeNode(params);
                case "SET_NETWORK_DELAY" -> setNetworkDelay(params);
                case "SET_PACKET_LOSS" -> setPacketLoss(params);
                default -> eventBus.publish("SIMULATION", "WARN", "Unknown command: " + type);
            }
        } catch (Exception e) {
            log.error("Simulation command failed: {}", type, e);
            eventBus.publish("SIMULATION", "ERROR", "Command failed: " + type + " - " + e.getMessage());
        }
    }

    private void generateTraffic(Map<String, Object> params) {
        int count = params.containsKey("count") ? (int) params.get("count") : 100;
        publishSimEvent("TRAFFIC_START", Map.of("count", count));

        Random rand = new Random();
        String[] words = {"alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa"};

        for (int i = 0; i < count; i++) {
            String key = words[rand.nextInt(words.length)] + "-" + rand.nextInt(1000);
            String value = "value-" + rand.nextInt(10000);
            List<Node> healthy = clusterManager.getHealthyNodes();
            if (healthy.isEmpty()) break;

            Node coordinator = healthy.get(rand.nextInt(healthy.size()));
            try {
                kvController.put(new KvController.KvRequest(key, value, coordinator.getId()));
            } catch (Exception e) {
                log.debug("Traffic gen write failed: {}", e.getMessage());
            }

            if (i % 100 == 0) {
                publishSimEvent("TRAFFIC_PROGRESS", Map.of("done", i, "total", count));
            }
        }
        publishSimEvent("TRAFFIC_DONE", Map.of("count", count));
    }

    private void concurrentWrites(Map<String, Object> params) {
        String key = "concurrent-key-" + System.currentTimeMillis();
        List<Node> healthy = clusterManager.getHealthyNodes();
        if (healthy.size() < 2) {
            eventBus.publish("SIMULATION", "WARN", "Need at least 2 nodes for concurrent writes");
            return;
        }
        publishSimEvent("CONCURRENT_WRITES_START", Map.of("key", key));
        // Write same key from multiple nodes to cause vector clock divergence
        for (int i = 0; i < Math.min(3, healthy.size()); i++) {
            Node n = healthy.get(i);
            kvController.put(new KvController.KvRequest(key, "value-from-" + n.getId(), n.getId()));
        }
        publishSimEvent("CONCURRENT_WRITES_DONE", Map.of("key", key));
    }

    private void killNode(Map<String, Object> params) {
        String nodeId = (String) params.get("nodeId");
        if (nodeId == null) {
            List<Node> healthy = clusterManager.getHealthyNodes();
            if (healthy.isEmpty()) return;
            nodeId = healthy.get(new Random().nextInt(healthy.size())).getId();
        }
        clusterManager.markNodeDead(nodeId);
        publishSimEvent("NODE_KILLED", Map.of("nodeId", nodeId));
    }

    private void restartNode(Map<String, Object> params) {
        String nodeId = (String) params.get("nodeId");
        if (nodeId == null) return;
        clusterManager.markNodeHealthy(nodeId);
        publishSimEvent("NODE_RESTARTED", Map.of("nodeId", nodeId));
    }

    private void addNode(Map<String, Object> params) {
        String nodeId = (String) params.getOrDefault("nodeId", "N" + (clusterManager.getAllNodes().size() + 1));
        Node node = clusterManager.createNode(nodeId);
        publishSimEvent("NODE_ADDED", Map.of("nodeId", node.getId()));
    }

    private void removeNode(Map<String, Object> params) {
        String nodeId = (String) params.get("nodeId");
        if (nodeId == null) return;
        clusterManager.removeNode(nodeId);
        publishSimEvent("NODE_REMOVED", Map.of("nodeId", nodeId));
    }

    private void setNetworkDelay(Map<String, Object> params) {
        long ms = ((Number) params.getOrDefault("ms", 0)).longValue();
        appConfig.getNetwork().setDelayMs(ms);
        publishSimEvent("NETWORK_DELAY_SET", Map.of("ms", ms));
    }

    private void setPacketLoss(Map<String, Object> params) {
        int pct = ((Number) params.getOrDefault("pct", 0)).intValue();
        appConfig.getNetwork().setPacketLossPct(pct);
        publishSimEvent("PACKET_LOSS_SET", Map.of("pct", pct));
    }

    private void publishSimEvent(String type, Map<String, Object> data) {
        Map<String, Object> event = new HashMap<>(data);
        event.put("type", type);
        event.put("timestamp", Instant.now());
        eventPublisher.publishSimulation(event);
        eventBus.publish("SIMULATION", "INFO", "Simulation event: " + type);
    }
}
