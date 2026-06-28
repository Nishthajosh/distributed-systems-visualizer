package com.dynamolab.api;

import com.dynamolab.merkle.AntiEntropyService;
import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.model.Node;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.simulation.SimulationService;
import com.dynamolab.wal.WALManager;
import com.dynamolab.model.WalEntry;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequiredArgsConstructor
public class MiscController {
    private final ClusterManager clusterManager;
    private final AntiEntropyService antiEntropyService;
    private final WALManager walManager;
    private final EventBus eventBus;
    private final SimulationService simulationService;

    @GetMapping("/api/merkle/{nodeId}")
    public ResponseEntity<?> getMerkleTree(@PathVariable String nodeId) {
        Optional<Node> nodeOpt = clusterManager.getNode(nodeId);
        if (nodeOpt.isEmpty()) return ResponseEntity.notFound().build();
        AntiEntropyService.MerkleTree tree = antiEntropyService.buildTree(nodeOpt.get());
        return ResponseEntity.ok(Map.of(
                "nodeId", nodeId,
                "root", tree.getRoot(),
                "leafCount", tree.getLeafHashes().size(),
                "leaves", tree.getLeafHashes()
        ));
    }

    @GetMapping("/api/wal/{nodeId}")
    public ResponseEntity<List<WalEntry>> getWal(@PathVariable String nodeId) {
        return ResponseEntity.ok(walManager.getEntriesForNode(nodeId));
    }

    @PostMapping("/api/wal/{nodeId}/replay")
    public ResponseEntity<?> replayWal(@PathVariable String nodeId) {
        return ResponseEntity.ok(Map.of("message", "WAL replay triggered for " + nodeId));
    }

    @GetMapping("/api/logs")
    public ResponseEntity<?> getLogs(
            @RequestParam(defaultValue = "100") int limit,
            @RequestParam(defaultValue = "") String type,
            @RequestParam(defaultValue = "") String nodeId) {
        return ResponseEntity.ok(eventBus.getRecentLogs(limit, type, nodeId));
    }

    @PostMapping("/api/simulate/command")
    public ResponseEntity<?> simulateCommand(@RequestBody Map<String, Object> body) {
        String type = (String) body.get("type");
        @SuppressWarnings("unchecked")
        Map<String, Object> params = body.containsKey("params")
                ? (Map<String, Object>) body.get("params")
                : Map.of();
        if (type == null) return ResponseEntity.badRequest().body(Map.of("error", "type required"));
        simulationService.executeCommand(type, params);
        return ResponseEntity.accepted().body(Map.of("accepted", type));
    }
}
