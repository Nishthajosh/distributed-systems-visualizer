package com.dynamolab.conflict;

import com.dynamolab.model.ConflictEntry;
import com.dynamolab.model.VersionedValue;
import com.dynamolab.simulation.EventBus;
import com.dynamolab.vectorclock.VectorClockEngine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class ConflictDetector {
    private final VectorClockEngine vectorClockEngine;
    private final EventBus eventBus;

    private final Map<String, ConflictEntry> conflictStore = new ConcurrentHashMap<>();

    public Optional<ConflictEntry> detect(String key, VersionedValue existing, VersionedValue incoming) {
        if (existing == null) return Optional.empty();

        VectorClockEngine.VectorClockRelation rel =
                vectorClockEngine.compare(existing.getVectorClock(), incoming.getVectorClock());

        if (rel == VectorClockEngine.VectorClockRelation.CONCURRENT) {
            ConflictEntry conflict = ConflictEntry.builder()
                    .id(UUID.randomUUID().toString())
                    .key(key)
                    .conflictingVersions(List.of(existing, incoming))
                    .detectedAt(Instant.now())
                    .status("UNRESOLVED")
                    .build();
            conflictStore.put(conflict.getId(), conflict);

            eventBus.publish("CONFLICT", "WARN",
                    "Concurrent write conflict detected for key '" + key + "'", null, key, null);
            return Optional.of(conflict);
        }
        return Optional.empty();
    }

    public Optional<VersionedValue> resolve(String conflictId, String strategy, String mergedValue) {
        ConflictEntry conflict = conflictStore.get(conflictId);
        if (conflict == null) return Optional.empty();

        VersionedValue resolved;
        if ("LWW".equals(strategy) || mergedValue == null) {
            // Last Write Wins
            resolved = conflict.getConflictingVersions().stream()
                    .max(Comparator.comparing(VersionedValue::getTimestamp))
                    .orElse(null);
        } else {
            // Manual merge
            VersionedValue v = conflict.getConflictingVersions().get(0);
            Map<String, Long> mergedClock = vectorClockEngine.merge(
                    conflict.getConflictingVersions().get(0).getVectorClock(),
                    conflict.getConflictingVersions().get(1).getVectorClock()
            );
            resolved = VersionedValue.builder()
                    .key(conflict.getKey())
                    .value(mergedValue)
                    .vectorClock(mergedClock)
                    .timestamp(Instant.now())
                    .nodeId("MERGED")
                    .version(v.getVersion() + 1)
                    .build();
        }

        conflict.setStatus("RESOLVED");
        conflict.setResolvedValue(resolved != null ? resolved.getValue() : null);
        conflict.setResolveStrategy(strategy);

        eventBus.publish("CONFLICT", "INFO",
                "Conflict resolved for key '" + conflict.getKey() + "' using " + strategy, null, conflict.getKey(), null);

        return Optional.ofNullable(resolved);
    }

    public List<ConflictEntry> getAllConflicts() {
        return new ArrayList<>(conflictStore.values());
    }

    public Optional<ConflictEntry> getConflict(String id) {
        return Optional.ofNullable(conflictStore.get(id));
    }
}
