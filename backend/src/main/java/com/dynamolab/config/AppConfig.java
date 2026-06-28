package com.dynamolab.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "dynamolab")
@Getter
@Setter
public class AppConfig {
    private ClusterConfig cluster = new ClusterConfig();
    private ReplicationConfig replication = new ReplicationConfig();
    private QuorumConfig quorum = new QuorumConfig();
    private GossipConfig gossip = new GossipConfig();
    private FailureConfig failure = new FailureConfig();
    private HashingConfig hashing = new HashingConfig();
    private NetworkConfig network = new NetworkConfig();
    private SimulationConfig simulation = new SimulationConfig();

    @Getter @Setter
    public static class ClusterConfig {
        private int nodeCount = 5;
    }

    @Getter @Setter
    public static class ReplicationConfig {
        private int factor = 3;
        private long delayMs = 50;
    }

    @Getter @Setter
    public static class QuorumConfig {
        private int read = 2;
        private int write = 2;
    }

    @Getter @Setter
    public static class GossipConfig {
        private long heartbeatIntervalMs = 2000;
    }

    @Getter @Setter
    public static class FailureConfig {
        private long timeoutMs = 6000;
    }

    @Getter @Setter
    public static class HashingConfig {
        private int vnodesPerNode = 150;
    }

    @Getter @Setter
    public static class NetworkConfig {
        private long delayMs = 0;
        private int packetLossPct = 0;
    }

    @Getter @Setter
    public static class SimulationConfig {
        private int requestRate = 10;
    }
}
