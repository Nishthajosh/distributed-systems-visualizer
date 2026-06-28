package com.dynamolab.api;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.model.Node;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cluster")
@RequiredArgsConstructor
public class ClusterController {
    private final ClusterManager clusterManager;

    @GetMapping("/nodes")
    public ResponseEntity<List<Map<String, Object>>> getNodes() {
        List<Map<String, Object>> result = clusterManager.getAllNodes().stream()
                .map(this::nodeToMap)
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/nodes")
    public ResponseEntity<?> addNode(@RequestBody Map<String, String> body) {
        String nodeId = body.getOrDefault("nodeId", "N" + (clusterManager.getAllNodes().size() + 1));
        Node node = clusterManager.createNode(nodeId);
        return ResponseEntity.ok(nodeToMap(node));
    }

    @DeleteMapping("/nodes/{nodeId}")
    public ResponseEntity<?> removeNode(@PathVariable String nodeId) {
        boolean removed = clusterManager.removeNode(nodeId);
        if (removed) {
            return ResponseEntity.ok(Map.of("removed", nodeId));
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/nodes/{nodeId}/kill")
    public ResponseEntity<?> killNode(@PathVariable String nodeId) {
        clusterManager.markNodeDead(nodeId);
        return ResponseEntity.ok(Map.of("nodeId", nodeId, "status", "DEAD"));
    }

    @PostMapping("/nodes/{nodeId}/restart")
    public ResponseEntity<?> restartNode(@PathVariable String nodeId) {
        clusterManager.markNodeHealthy(nodeId);
        return ResponseEntity.ok(Map.of("nodeId", nodeId, "status", "HEALTHY"));
    }

    private Map<String, Object> nodeToMap(Node node) {
        return Map.of(
                "id", node.getId(),
                "name", node.getName(),
                "host", node.getHost(),
                "port", node.getPort(),
                "status", node.getStatus(),
                "keysStored", node.getStorage().size(),
                "joinedAt", node.getJoinedAt() != null ? node.getJoinedAt().toString() : "",
                "lastHeartbeat", node.getLastHeartbeat() != null ? node.getLastHeartbeat().toString() : "",
                "phiValue", node.getPhiValue()
        );
    }
}
