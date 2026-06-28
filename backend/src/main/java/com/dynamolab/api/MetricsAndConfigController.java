package com.dynamolab.api;

import com.dynamolab.config.AppConfig;
import com.dynamolab.metrics.MetricsCollector;
import com.dynamolab.model.Metrics;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class MetricsAndConfigController {
    private final MetricsCollector metricsCollector;
    private final AppConfig appConfig;

    @GetMapping("/api/metrics")
    public ResponseEntity<Metrics> getMetrics() {
        return ResponseEntity.ok(metricsCollector.getLatestMetrics());
    }

    @PutMapping("/api/config")
    public ResponseEntity<Map<String, Object>> updateConfig(@RequestBody Map<String, Object> body) {
        if (body.containsKey("replicationFactor")) {
            appConfig.getReplication().setFactor(((Number) body.get("replicationFactor")).intValue());
        }
        if (body.containsKey("readQuorum")) {
            appConfig.getQuorum().setRead(((Number) body.get("readQuorum")).intValue());
        }
        if (body.containsKey("writeQuorum")) {
            appConfig.getQuorum().setWrite(((Number) body.get("writeQuorum")).intValue());
        }
        if (body.containsKey("heartbeatIntervalMs")) {
            appConfig.getGossip().setHeartbeatIntervalMs(((Number) body.get("heartbeatIntervalMs")).longValue());
        }
        if (body.containsKey("failureTimeoutMs")) {
            appConfig.getFailure().setTimeoutMs(((Number) body.get("failureTimeoutMs")).longValue());
        }
        if (body.containsKey("replicationDelayMs")) {
            appConfig.getReplication().setDelayMs(((Number) body.get("replicationDelayMs")).longValue());
        }
        if (body.containsKey("networkDelayMs")) {
            appConfig.getNetwork().setDelayMs(((Number) body.get("networkDelayMs")).longValue());
        }
        if (body.containsKey("packetLossPct")) {
            appConfig.getNetwork().setPacketLossPct(((Number) body.get("packetLossPct")).intValue());
        }
        if (body.containsKey("requestRate")) {
            appConfig.getSimulation().setRequestRate(((Number) body.get("requestRate")).intValue());
        }
        return ResponseEntity.ok(getCurrentConfig());
    }

    @GetMapping("/api/config")
    public ResponseEntity<Map<String, Object>> getConfig() {
        return ResponseEntity.ok(getCurrentConfig());
    }

    private Map<String, Object> getCurrentConfig() {
        return Map.of(
                "replicationFactor", appConfig.getReplication().getFactor(),
                "readQuorum", appConfig.getQuorum().getRead(),
                "writeQuorum", appConfig.getQuorum().getWrite(),
                "heartbeatIntervalMs", appConfig.getGossip().getHeartbeatIntervalMs(),
                "failureTimeoutMs", appConfig.getFailure().getTimeoutMs(),
                "replicationDelayMs", appConfig.getReplication().getDelayMs(),
                "networkDelayMs", appConfig.getNetwork().getDelayMs(),
                "packetLossPct", appConfig.getNetwork().getPacketLossPct(),
                "requestRate", appConfig.getSimulation().getRequestRate()
        );
    }
}
