package com.dynamolab.websocket;

import com.dynamolab.model.LogEntry;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
@RequiredArgsConstructor
public class EventPublisher {
    private final SimpMessagingTemplate messagingTemplate;

    public void publishMetrics(Object metrics) {
        messagingTemplate.convertAndSend("/topic/metrics", metrics);
    }

    public void publishNodeChange(Object nodeEvent) {
        messagingTemplate.convertAndSend("/topic/nodes", nodeEvent);
    }

    public void publishRequest(Object requestEvent) {
        messagingTemplate.convertAndSend("/topic/requests", requestEvent);
    }

    public void publishGossip(Object gossipEvent) {
        messagingTemplate.convertAndSend("/topic/gossip", gossipEvent);
    }

    public void publishReplication(Object replicationEvent) {
        messagingTemplate.convertAndSend("/topic/replication", replicationEvent);
    }

    public void publishFailure(Object failureEvent) {
        messagingTemplate.convertAndSend("/topic/failures", failureEvent);
    }

    public void publishHintedHandoff(Object handoffEvent) {
        messagingTemplate.convertAndSend("/topic/hinted-handoff", handoffEvent);
    }

    public void publishReadRepair(Object repairEvent) {
        messagingTemplate.convertAndSend("/topic/read-repair", repairEvent);
    }

    public void publishMerkle(Object merkleEvent) {
        messagingTemplate.convertAndSend("/topic/merkle", merkleEvent);
    }

    public void publishLog(LogEntry logEntry) {
        messagingTemplate.convertAndSend("/topic/logs", logEntry);
    }

    public void publishQuorum(Object quorumEvent) {
        messagingTemplate.convertAndSend("/topic/quorum", quorumEvent);
    }

    public void publishSimulation(Object simEvent) {
        messagingTemplate.convertAndSend("/topic/simulation", simEvent);
    }
}
