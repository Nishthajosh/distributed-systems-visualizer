package com.dynamolab.wal;

import com.dynamolab.model.WalEntry;
import com.dynamolab.storage.StorageService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@Service
@Slf4j
@RequiredArgsConstructor
public class WALManager {
    private final WalRepository walRepository;
    private final ObjectMapper objectMapper;

    private final AtomicLong sequenceCounter = new AtomicLong(0);

    public WalEntry logWrite(String nodeId, String key, String value, Map<String, Long> vectorClock) {
        try {
            WalEntry entry = WalEntry.builder()
                    .nodeId(nodeId)
                    .operation("PUT")
                    .key(key)
                    .value(value)
                    .vectorClockJson(objectMapper.writeValueAsString(vectorClock))
                    .timestamp(Instant.now())
                    .applied(false)
                    .sequenceNumber(sequenceCounter.incrementAndGet())
                    .build();
            return walRepository.save(entry);
        } catch (Exception e) {
            log.error("Failed to log WAL entry", e);
            return null;
        }
    }

    public WalEntry logDelete(String nodeId, String key) {
        WalEntry entry = WalEntry.builder()
                .nodeId(nodeId)
                .operation("DELETE")
                .key(key)
                .timestamp(Instant.now())
                .applied(false)
                .sequenceNumber(sequenceCounter.incrementAndGet())
                .build();
        return walRepository.save(entry);
    }

    public void markApplied(Long id) {
        walRepository.findById(id).ifPresent(e -> {
            e.setApplied(true);
            walRepository.save(e);
        });
    }

    public List<WalEntry> getEntriesForNode(String nodeId) {
        return walRepository.findByNodeIdOrderBySequenceNumberAsc(nodeId);
    }

    public List<WalEntry> getUnappliedEntries(String nodeId) {
        return walRepository.findByNodeIdAndAppliedFalseOrderBySequenceNumberAsc(nodeId);
    }

    public void replay(String nodeId, StorageService storageService) {
        List<WalEntry> unapplied = getUnappliedEntries(nodeId);
        for (WalEntry entry : unapplied) {
            try {
                if ("PUT".equals(entry.getOperation())) {
                    Map<String, Long> clock = objectMapper.readValue(
                            entry.getVectorClockJson() != null ? entry.getVectorClockJson() : "{}",
                            new TypeReference<>() {});
                    storageService.put(entry.getKey(), entry.getValue(), nodeId);
                } else if ("DELETE".equals(entry.getOperation())) {
                    storageService.delete(entry.getKey(), nodeId);
                }
                markApplied(entry.getId());
            } catch (Exception e) {
                log.error("WAL replay error for entry {}", entry.getId(), e);
            }
        }
        log.info("WAL replay complete for node {}: {} entries", nodeId, unapplied.size());
    }
}
