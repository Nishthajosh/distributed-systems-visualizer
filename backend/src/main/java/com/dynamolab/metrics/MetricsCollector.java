package com.dynamolab.metrics;

import com.dynamolab.cluster.ClusterManager;
import com.dynamolab.handoff.HintedHandoffManager;
import com.dynamolab.model.Metrics;
import com.dynamolab.model.Node;
import com.dynamolab.quorum.QuorumManager;
import com.dynamolab.repair.ReadRepairService;
import com.dynamolab.replication.ReplicaManager;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

@Service
@Slf4j
@RequiredArgsConstructor
public class MetricsCollector {
    private final ClusterManager clusterManager;
    private final QuorumManager quorumManager;
    private final ReplicaManager replicaManager;
    private final ReadRepairService readRepairService;
    private final HintedHandoffManager hintedHandoffManager;
    private final EventPublisher eventPublisher;

    private final AtomicLong totalReads = new AtomicLong(0);
    private final AtomicLong totalWrites = new AtomicLong(0);
    private final AtomicLong totalReadLatency = new AtomicLong(0);
    private final AtomicLong totalWriteLatency = new AtomicLong(0);
    private final AtomicLong lastSecondOps = new AtomicLong(0);
    private volatile double throughputRps = 0;
    private final AtomicReference<Metrics> latestMetrics = new AtomicReference<>();

    @Scheduled(fixedDelay = 500)
    public void collect() {
        List<Node> allNodes = clusterManager.getAllNodes();
        long active = allNodes.stream().filter(n -> n.getStatus() == Node.NodeStatus.HEALTHY).count();
        long failed = allNodes.stream().filter(n -> n.getStatus() == Node.NodeStatus.DEAD).count();
        long totalKeys = allNodes.stream().mapToLong(n -> n.getStorage().size()).sum();

        Map<String, Metrics.NodeMetrics> perNode = new LinkedHashMap<>();
        Random rand = new Random();
        for (Node node : allNodes) {
            double cpu = node.getStatus() == Node.NodeStatus.HEALTHY
                    ? 20 + rand.nextDouble() * 40 + (double) node.getStorage().size() / 100
                    : 0;
            double mem = node.getStatus() == Node.NodeStatus.HEALTHY
                    ? 30 + rand.nextDouble() * 30 + (double) node.getStorage().size() / 200
                    : 0;

            perNode.put(node.getId(), Metrics.NodeMetrics.builder()
                    .nodeId(node.getId())
                    .cpuSimPct(Math.min(cpu, 100))
                    .memorySimPct(Math.min(mem, 100))
                    .keysStored(node.getStorage().size())
                    .replicationLagMs(replicaManager.getAvgReplicationLagMs())
                    .requestsHandled(node.getRequestsHandled())
                    .status(node.getStatus().name())
                    .build());
        }

        long reads = totalReads.get();
        long writes = totalWrites.get();
        double avgReadLatency = reads > 0 ? (double) totalReadLatency.get() / reads : 0;
        double avgWriteLatency = writes > 0 ? (double) totalWriteLatency.get() / writes : 0;

        Metrics metrics = Metrics.builder()
                .timestamp(Instant.now())
                .activeNodes((int) active)
                .failedNodes((int) failed)
                .keysStored(totalKeys)
                .replicationLagMs(replicaManager.getAvgReplicationLagMs())
                .readLatencyMs(avgReadLatency)
                .writeLatencyMs(avgWriteLatency)
                .throughputRps(throughputRps)
                .quorumSuccessRate(quorumManager.getSuccessRate())
                .readRepairCount(readRepairService.getRepairCount())
                .hintedHandoffCount(hintedHandoffManager.getTotalHintCount())
                .perNode(perNode)
                .build();

        latestMetrics.set(metrics);
        eventPublisher.publishMetrics(metrics);
    }

    public void recordRead(long latencyMs) {
        totalReads.incrementAndGet();
        totalReadLatency.addAndGet(latencyMs);
        lastSecondOps.incrementAndGet();
    }

    public void recordWrite(long latencyMs) {
        totalWrites.incrementAndGet();
        totalWriteLatency.addAndGet(latencyMs);
        lastSecondOps.incrementAndGet();
    }

    @Scheduled(fixedDelay = 1000)
    public void calculateThroughput() {
        throughputRps = lastSecondOps.getAndSet(0);
    }

    public Metrics getLatestMetrics() {
        return latestMetrics.get();
    }
}
