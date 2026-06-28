package com.dynamolab.hashing;

import com.dynamolab.model.Node;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.concurrent.ConcurrentSkipListMap;

@Component
@Slf4j
public class ConsistentHashRing {
    private final ConcurrentSkipListMap<Long, String> ring = new ConcurrentSkipListMap<>();
    private final Map<String, Node> nodeMap = new java.util.concurrent.ConcurrentHashMap<>();
    private final Map<String, List<Long>> nodeVnodes = new java.util.concurrent.ConcurrentHashMap<>();
    private int vnodesPerNode = 150;

    public void setVnodesPerNode(int v) {
        this.vnodesPerNode = v;
    }

    public void addNode(Node node) {
        nodeMap.put(node.getId(), node);
        List<Long> positions = new ArrayList<>();
        for (int i = 0; i < vnodesPerNode; i++) {
            long hash = hash(node.getId() + "-vnode-" + i);
            ring.put(hash, node.getId());
            positions.add(hash);
            node.getVnodes().add((int)(hash % Integer.MAX_VALUE));
        }
        nodeVnodes.put(node.getId(), positions);
        log.info("Added node {} to ring with {} vnodes", node.getId(), vnodesPerNode);
    }

    public void removeNode(String nodeId) {
        List<Long> positions = nodeVnodes.remove(nodeId);
        if (positions != null) {
            positions.forEach(ring::remove);
        }
        nodeMap.remove(nodeId);
        log.info("Removed node {} from ring", nodeId);
    }

    public Optional<Node> getNode(String key) {
        if (ring.isEmpty()) return Optional.empty();
        long hash = hash(key);
        Map.Entry<Long, String> entry = ring.ceilingEntry(hash);
        if (entry == null) entry = ring.firstEntry();
        return Optional.ofNullable(nodeMap.get(entry.getValue()));
    }

    public List<Node> getSuccessors(String key, int n) {
        if (ring.isEmpty()) return Collections.emptyList();
        List<Node> successors = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        long hash = hash(key);

        // Get all entries starting from hash, wrapping around
        NavigableMap<Long, String> tailMap = ring.tailMap(hash, true);
        Iterator<Map.Entry<Long, String>> iter = tailMap.entrySet().iterator();

        while (successors.size() < n) {
            if (!iter.hasNext()) {
                iter = ring.entrySet().iterator();
            }
            if (!iter.hasNext()) break;
            Map.Entry<Long, String> e = iter.next();
            String nodeId = e.getValue();
            if (!seen.contains(nodeId)) {
                seen.add(nodeId);
                Node node = nodeMap.get(nodeId);
                if (node != null && node.getStatus() == Node.NodeStatus.HEALTHY) {
                    successors.add(node);
                }
            }
            if (seen.size() >= nodeMap.size()) break;
        }

        return successors;
    }

    public List<Node> getAllNodes() {
        return new ArrayList<>(nodeMap.values());
    }

    public Map<Long, String> getRingSnapshot() {
        return new TreeMap<>(ring);
    }

    public Map<String, List<Long>> getNodeVnodes() {
        return Collections.unmodifiableMap(nodeVnodes);
    }

    public long hash(String key) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(key.getBytes(StandardCharsets.UTF_8));
            long h = 0;
            for (int i = 0; i < 8; i++) {
                h = (h << 8) | (digest[i] & 0xFF);
            }
            return h & Long.MAX_VALUE;
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-1 not available", e);
        }
    }

    public int size() {
        return nodeMap.size();
    }

    public boolean isEmpty() {
        return ring.isEmpty();
    }
}
