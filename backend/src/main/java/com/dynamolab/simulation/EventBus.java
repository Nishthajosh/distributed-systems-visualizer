package com.dynamolab.simulation;

import com.dynamolab.model.LogEntry;
import com.dynamolab.websocket.EventPublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicLong;

@Component
@Slf4j
@RequiredArgsConstructor
public class EventBus {
    private static final int MAX_LOG_SIZE = 5000;

    private final EventPublisher eventPublisher;
    private final ConcurrentLinkedDeque<LogEntry> eventLog = new ConcurrentLinkedDeque<>();
    private final AtomicLong sequence = new AtomicLong(0);

    public void publish(String type, String level, String message, String nodeId, String key, Map<String, Object> details) {
        LogEntry entry = LogEntry.builder()
                .id(UUID.randomUUID().toString())
                .timestamp(Instant.now())
                .level(level)
                .type(type)
                .message(message)
                .nodeId(nodeId)
                .key(key)
                .details(details)
                .build();

        eventLog.addFirst(entry);
        while (eventLog.size() > MAX_LOG_SIZE) {
            eventLog.pollLast();
        }

        try {
            eventPublisher.publishLog(entry);
        } catch (Exception e) {
            log.debug("Failed to publish log event: {}", e.getMessage());
        }
    }

    public void publish(String type, String level, String message) {
        publish(type, level, message, null, null, null);
    }

    public void publish(String type, String level, String message, String nodeId) {
        publish(type, level, message, nodeId, null, null);
    }

    public List<LogEntry> getRecentLogs(int limit, String type, String nodeId) {
        return eventLog.stream()
                .filter(e -> type == null || type.isEmpty() || type.equals(e.getType()))
                .filter(e -> nodeId == null || nodeId.isEmpty() || nodeId.equals(e.getNodeId()))
                .limit(limit)
                .toList();
    }

    public List<LogEntry> getAllLogs() {
        return new ArrayList<>(eventLog);
    }
}
