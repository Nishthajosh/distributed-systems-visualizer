package com.dynamolab.merkle;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class AntiEntropyService {
    private final ClusterManager clusterManager;
    private final ConsistentHashRing ring;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    @Scheduled(fixedDelay = 10000)
    public void runAntiEntropy() {
        List<Node> healthyNodes = clusterManager.getHealthyNodes();
        if (healthyNodes.size() < 2) return;

        // Compare pairs of nodes
        for (int i = 0; i < healthyNodes.size() - 1; i++) {
            Node n1 = healthyNodes.get(i);
            Node n2 = healthyNodes.get(i + 1);
            compareAndSync(n1, n2);
        }
    }

    public MerkleTree buildTree(Node node) {
        Map<String, VersionedValue> storage = node.getStorage();
        return new MerkleTree(storage, node.getId());
    }

    private void compareAndSync(Node n1, Node n2) {
        MerkleTree t1 = buildTree(n1);
        MerkleTree t2 = buildTree(n2);

        Map<String, Object> compareEvent = new HashMap<>();
        compareEvent.put("type", "MERKLE_COMPARE");
        compareEvent.put("node1", n1.getId());
        compareEvent.put("node2", n2.getId());
        compareEvent.put("root1", t1.getRoot());
        compareEvent.put("root2", t2.getRoot());
        compareEvent.put("timestamp", Instant.now());
        eventPublisher.publishMerkle(compareEvent);

        if (!t1.getRoot().equals(t2.getRoot())) {
            // Find differing keys and sync
            List<String> toSync = t1.getDifferingKeys(t2);
            for (String key : toSync) {
                VersionedValue v1 = n1.getStorage().get(key);
                VersionedValue v2 = n2.getStorage().get(key);
                if (v1 != null && (v2 == null || v1.getVersion() > v2.getVersion())) {
                    n2.getStorage().put(key, v1);
                } else if (v2 != null) {
                    n1.getStorage().put(key, v2);
                }
            }

            Map<String, Object> syncEvent = new HashMap<>();
            syncEvent.put("type", "MERKLE_SYNC");
            syncEvent.put("node1", n1.getId());
            syncEvent.put("node2", n2.getId());
            syncEvent.put("syncedKeys", toSync.size());
            syncEvent.put("timestamp", Instant.now());
            eventPublisher.publishMerkle(syncEvent);

            eventBus.publish("MERKLE", "INFO",
                    "Anti-entropy sync: " + toSync.size() + " keys between " + n1.getId() + " and " + n2.getId());
        }
    }

    public static class MerkleTree {
        private final Map<String, String> leafHashes = new LinkedHashMap<>();
        private final String nodeId;
        private final String root;

        public MerkleTree(Map<String, VersionedValue> storage, String nodeId) {
            this.nodeId = nodeId;
            for (Map.Entry<String, VersionedValue> e : storage.entrySet()) {
                leafHashes.put(e.getKey(), sha256(e.getKey() + ":" +
                        (e.getValue().getValue() != null ? e.getValue().getValue() : "null") + ":" +
                        e.getValue().getVersion()));
            }
            this.root = computeRoot();
        }

        private String computeRoot() {
            if (leafHashes.isEmpty()) return sha256("empty");
            List<String> hashes = new ArrayList<>(leafHashes.values());
            while (hashes.size() > 1) {
                List<String> parents = new ArrayList<>();
                for (int i = 0; i < hashes.size(); i += 2) {
                    String left = hashes.get(i);
                    String right = (i + 1 < hashes.size()) ? hashes.get(i + 1) : left;
                    parents.add(sha256(left + right));
                }
                hashes = parents;
            }
            return hashes.get(0);
        }

        public String getRoot() { return root; }
        public Map<String, String> getLeafHashes() { return Collections.unmodifiableMap(leafHashes); }
        public String getNodeId() { return nodeId; }

        public List<String> getDifferingKeys(MerkleTree other) {
            List<String> diff = new ArrayList<>();
            for (Map.Entry<String, String> e : leafHashes.entrySet()) {
                if (!e.getValue().equals(other.leafHashes.get(e.getKey()))) {
                    diff.add(e.getKey());
                }
            }
            return diff;
        }

        private static String sha256(String input) {
            try {
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
                StringBuilder sb = new StringBuilder();
                for (byte b : hash) sb.append(String.format("%02x", b));
                return sb.toString().substring(0, 16);
            } catch (NoSuchAlgorithmException e) {
                return Integer.toHexString(input.hashCode());
            }
        }
    }
}
