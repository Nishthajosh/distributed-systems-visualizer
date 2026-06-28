package com.dynamolab.storage;

import com.dynamolab.model.VersionedValue;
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
public class StorageService {
    private final ConcurrentHashMap<String, VersionedValue> store = new ConcurrentHashMap<>();
    private final VectorClockEngine vectorClockEngine;

    public VersionedValue put(String key, String value, String nodeId) {
        VersionedValue existing = store.get(key);
        Map<String, Long> newClock;
        long version;

        if (existing != null) {
            newClock = vectorClockEngine.increment(existing.getVectorClock(), nodeId);
            version = existing.getVersion() + 1;
        } else {
            newClock = vectorClockEngine.increment(vectorClockEngine.create(), nodeId);
            version = 1;
        }

        VersionedValue vv = VersionedValue.builder()
                .key(key)
                .value(value)
                .vectorClock(newClock)
                .timestamp(Instant.now())
                .nodeId(nodeId)
                .version(version)
                .deleted(false)
                .build();

        store.put(key, vv);
        return vv;
    }

    public VersionedValue putVersioned(String key, VersionedValue vv) {
        store.put(key, vv);
        return vv;
    }

    public Optional<VersionedValue> get(String key) {
        VersionedValue vv = store.get(key);
        if (vv == null || vv.isDeleted()) return Optional.empty();
        return Optional.of(vv);
    }

    public Optional<VersionedValue> getRaw(String key) {
        return Optional.ofNullable(store.get(key));
    }

    public boolean delete(String key, String nodeId) {
        VersionedValue existing = store.get(key);
        if (existing != null) {
            Map<String, Long> newClock = vectorClockEngine.increment(existing.getVectorClock(), nodeId);
            VersionedValue tombstone = VersionedValue.builder()
                    .key(key)
                    .value(null)
                    .vectorClock(newClock)
                    .timestamp(Instant.now())
                    .nodeId(nodeId)
                    .version(existing.getVersion() + 1)
                    .deleted(true)
                    .build();
            store.put(key, tombstone);
            return true;
        }
        return false;
    }

    public Map<String, VersionedValue> getAll() {
        Map<String, VersionedValue> result = new HashMap<>();
        store.forEach((k, v) -> {
            if (!v.isDeleted()) result.put(k, v);
        });
        return result;
    }

    public Map<String, VersionedValue> getAllRaw() {
        return Collections.unmodifiableMap(store);
    }

    public long size() {
        return store.values().stream().filter(v -> !v.isDeleted()).count();
    }

    public void clear() {
        store.clear();
    }
}
