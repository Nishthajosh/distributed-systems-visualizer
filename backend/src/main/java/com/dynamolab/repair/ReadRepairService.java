package com.dynamolab.repair;

import com.dynamolab.config.AppConfig;
import com.dynamolab.hashing.ConsistentHashRing;
import com.dynamolab.model.Node;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.vectorclock.VectorClockEngine;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReadRepairService {
    private final ConsistentHashRing ring;
    private final AppConfig appConfig;
    private final VectorClockEngine vectorClockEngine;
    private final EventBus eventBus;
    private final EventPublisher eventPublisher;

    private final AtomicLong repairCount = new AtomicLong(0);

    @Async
    public void repairIfStale(String key, VersionedValue freshValue, List<Node> replicas) {
        for (Node replica : replicas) {
            if (replica.getStatus() != Node.NodeStatus.HEALTHY) continue;

            VersionedValue stored = replica.getStorage().get(key);
            if (stored == null || isStale(stored, freshValue)) {
                repair(key, freshValue, replica);
            }
        }
    }

    private boolean isStale(VersionedValue stored, VersionedValue fresh) {
        VectorClockEngine.VectorClockRelation rel =
                vectorClockEngine.compare(stored.getVectorClock(), fresh.getVectorClock());
        return rel == VectorClockEngine.VectorClockRelation.BEFORE;
    }

    private void repair(String key, VersionedValue freshValue, Node replica) {
        Map<String, Object> startEvent = new HashMap<>();
        startEvent.put("type", "REPAIR_START");
        startEvent.put("key", key);
        startEvent.put("targetNode", replica.getId());
        startEvent.put("timestamp", Instant.now());
        eventPublisher.publishReadRepair(startEvent);

        replica.getStorage().put(key, freshValue);
        replica.setKeysStored(replica.getStorage().size());
        repairCount.incrementAndGet();

        Map<String, Object> doneEvent = new HashMap<>();
        doneEvent.put("type", "REPAIR_DONE");
        doneEvent.put("key", key);
        doneEvent.put("targetNode", replica.getId());
        doneEvent.put("timestamp", Instant.now());
        eventPublisher.publishReadRepair(doneEvent);

        eventBus.publish("READ_REPAIR", "INFO",
                "Read-repaired key '" + key + "' on node " + replica.getId(), replica.getId(), key, null);
    }

    public long getRepairCount() {
        return repairCount.get();
    }
}
