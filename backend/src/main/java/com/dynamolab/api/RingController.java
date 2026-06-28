package com.dynamolab.api;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/ring")
@RequiredArgsConstructor
public class RingController {
    private final ConsistentHashRing ring;
    private final ClusterManager clusterManager;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getRing() {
        Map<String, Object> result = new LinkedHashMap<>();

        List<Map<String, Object>> nodes = clusterManager.getAllNodes().stream().map(n -> {
            Map<String, Object> nodeInfo = new LinkedHashMap<>();
            nodeInfo.put("id", n.getId());
            nodeInfo.put("name", n.getName());
            nodeInfo.put("status", n.getStatus());
            nodeInfo.put("vnodeCount", n.getVnodes().size());
            nodeInfo.put("vnodePositions", ring.getNodeVnodes().get(n.getId()) != null
                    ? ring.getNodeVnodes().get(n.getId()).stream().limit(20).toList()
                    : Collections.emptyList());
            return nodeInfo;
        }).toList();

        result.put("nodeCount", clusterManager.getAllNodes().size());
        result.put("vnodesPerNode", ring.getNodeVnodes().values().stream()
                .mapToInt(List::size).max().orElse(0));
        result.put("totalVnodes", ring.getRingSnapshot().size());
        result.put("nodes", nodes);

        return ResponseEntity.ok(result);
    }

    @GetMapping("/lookup")
    public ResponseEntity<Map<String, Object>> lookup(@RequestParam String key) {
        long hash = ring.hash(key);
        Optional<Node> primary = ring.getNode(key);
        List<Node> successors = ring.getSuccessors(key, 3);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("key", key);
        result.put("hash", hash);
        result.put("hashHex", Long.toHexString(hash));
        result.put("primaryNode", primary.map(Node::getId).orElse("none"));
        result.put("replicaNodes", successors.stream().map(Node::getId).toList());

        return ResponseEntity.ok(result);
    }

    @PostMapping("/node")
    public ResponseEntity<?> addNodeToRing(@RequestBody Map<String, String> body) {
        String nodeId = body.get("nodeId");
        if (nodeId == null) return ResponseEntity.badRequest().body("nodeId required");
        Node node = clusterManager.createNode(nodeId);
        return ResponseEntity.ok(Map.of("added", node.getId()));
    }
}
