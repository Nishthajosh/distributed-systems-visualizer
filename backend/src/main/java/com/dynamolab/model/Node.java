package com.dynamolab.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Node {
    private String id;
    private String name;
    private String host;
    private int port;
    @Builder.Default
    private NodeStatus status = NodeStatus.HEALTHY;
    @Builder.Default
    private Map<String, VersionedValue> storage = new ConcurrentHashMap<>();
    @Builder.Default
    private List<Integer> vnodes = new ArrayList<>();
    @Builder.Default
    private List<String> replicaOf = new ArrayList<>();
    private Instant joinedAt;
    private Instant lastHeartbeat;
    private double phiValue;
    private long keysStored;
    private long requestsHandled;

    public enum NodeStatus {
        HEALTHY, SUSPECT, DEAD
    }
}
