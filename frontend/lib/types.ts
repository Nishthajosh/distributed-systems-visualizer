export interface VersionedValue {
  key: string;
  value: string | null;
  vectorClock: Record<string, number>;
  timestamp: string;
  nodeId: string;
  version: number;
  deleted: boolean;
}

export interface Node {
  id: string;
  name: string;
  host: string;
  port: number;
  status: 'HEALTHY' | 'SUSPECT' | 'DEAD';
  keysStored: number;
  joinedAt: string;
  lastHeartbeat: string;
  phiValue: number;
}

export interface NodeMetrics {
  nodeId: string;
  cpuSimPct: number;
  memorySimPct: number;
  keysStored: number;
  replicationLagMs: number;
  requestsHandled: number;
  status: string;
}

export interface Metrics {
  timestamp: string;
  activeNodes: number;
  failedNodes: number;
  keysStored: number;
  replicationLagMs: number;
  readLatencyMs: number;
  writeLatencyMs: number;
  throughputRps: number;
  quorumSuccessRate: number;
  readRepairCount: number;
  hintedHandoffCount: number;
  perNode: Record<string, NodeMetrics>;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: string;
  type: string;
  message: string;
  nodeId: string | null;
  key: string | null;
  details: Record<string, unknown> | null;
}

export interface ConflictEntry {
  id: string;
  key: string;
  conflictingVersions: VersionedValue[];
  detectedAt: string;
  status: string;
  resolvedValue: string | null;
  resolveStrategy: string | null;
}

export interface RingInfo {
  nodeCount: number;
  vnodesPerNode: number;
  totalVnodes: number;
  nodes: {
    id: string;
    name: string;
    status: string;
    vnodeCount: number;
    vnodePositions: number[];
  }[];
}

export interface Config {
  replicationFactor: number;
  readQuorum: number;
  writeQuorum: number;
  heartbeatIntervalMs: number;
  failureTimeoutMs: number;
  replicationDelayMs: number;
  networkDelayMs: number;
  packetLossPct: number;
  requestRate: number;
}

export interface GossipEvent {
  type: string;
  from: string;
  to: string;
  timestamp: string;
  membershipSnapshot?: Record<string, unknown>;
}

export interface ReplicationEvent {
  type: string;
  source: string;
  target: string;
  key: string;
  latencyMs: number;
  timestamp: string;
}

export interface FailureEvent {
  type: string;
  nodeId: string;
  silentMs?: number;
  phi?: number;
  timestamp: string;
}

export interface QuorumEvent {
  type: string;
  nodeId: string;
  key: string;
  ack?: number;
  required?: number;
  reads?: number;
  timestamp: string;
}
