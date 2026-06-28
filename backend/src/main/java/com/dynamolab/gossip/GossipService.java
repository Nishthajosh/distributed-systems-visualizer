package com.dynamolab.gossip;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.config.AppConfig;
import com.dynamolab.model.Node;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class GossipService {
    private final ClusterManager clusterManager;
    private final AppConfig appConfig;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    private final Map<String, Instant> lastHeartbeat = new ConcurrentHashMap<>();
    private final Random random = new Random();

    @Scheduled(fixedDelayString = "#{@appConfig.gossip.heartbeatIntervalMs}")
    public void gossip() {
        List<Node> healthyNodes = clusterManager.getHealthyNodes();
        if (healthyNodes.size() < 2) return;

        for (Node sender : healthyNodes) {
            List<Node> peers = new ArrayList<>(healthyNodes);
            peers.remove(sender);
            Collections.shuffle(peers, random);
            int fanOut = Math.min(3, peers.size());

            for (int i = 0; i < fanOut; i++) {
                Node target = peers.get(i);
                sendHeartbeat(sender, target);
            }
        }
    }

    private void sendHeartbeat(Node sender, Node target) {
        lastHeartbeat.put(sender.getId(), Instant.now());
        sender.setLastHeartbeat(Instant.now());

        Map<String, Object> membershipSnapshot = new HashMap<>();
        clusterManager.getAllNodes().forEach(n ->
            membershipSnapshot.put(n.getId(), Map.of(
                "status", n.getStatus(),
                "lastHeartbeat", n.getLastHeartbeat() != null ? n.getLastHeartbeat() : Instant.now()
            ))
        );

        Map<String, Object> gossipEvent = new HashMap<>();
        gossipEvent.put("type", "HEARTBEAT");
        gossipEvent.put("from", sender.getId());
        gossipEvent.put("to", target.getId());
        gossipEvent.put("membershipSnapshot", membershipSnapshot);
        gossipEvent.put("timestamp", Instant.now());
        eventPublisher.publishGossip(gossipEvent);

        eventBus.publish("GOSSIP", "INFO",
                sender.getId() + " → " + target.getId() + " heartbeat", sender.getId());
    }

    public Instant getLastHeartbeat(String nodeId) {
        return lastHeartbeat.get(nodeId);
    }
}
