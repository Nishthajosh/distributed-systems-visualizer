# DynamoLab — Amazon Dynamo Distributed Systems Simulator

A real-time visualization dashboard that simulates all core Amazon Dynamo concepts. Watch consistent hashing, vector clocks, quorum reads/writes, gossip protocol, failure detection, and read repair — all animated live in your browser.

## Visual Enhancements (2026)

Major animation and visual polish pass — 18 new files added to make DynamoLab feel like a live distributed cloud infrastructure.

### New Animation Components (16 components)
| File | Description |
|------|-------------|
| `context/ThemeContext.tsx` | Dark/light theme toggle with localStorage persistence; toggles `dark` class on `<html>` |
| `hooks/useKeyboardShortcuts.ts` | Global keyboard shortcuts: K (kill node), R (restart), G (gossip), T (traffic), Space (pause), 1-7 (nav), ? (help) |
| `components/ui/KeyboardShortcutsOverlay.tsx` | Modal overlay listing all keyboard shortcuts |
| `components/ui/AnimatedCounter.tsx` | Smooth count-up animation with ease-out cubic for dashboard KPIs |
| `components/ui/HealthGauge.tsx` | SVG radial arc gauge (270°) showing cluster health score 0–100% |
| `components/animations/PacketFlow.tsx` | SVG particle system — glowing dots travel curved bezier paths; 7 color types (blue=read, green=write, orange=repair, purple=gossip, red=failure, cyan=recovery, yellow=hint) |
| `components/animations/HeartbeatPulse.tsx` | Concentric circle pulses on heartbeat; green=healthy, yellow=suspect, no pulse=dead |
| `components/animations/ReplicationBeam.tsx` | Animated beam from primary to replica; color shifts blue→green→gray as ACKs arrive |
| `components/quorum/QuorumAnimation.tsx` | ACK progress indicators per node + quorum success/failure banners with shake animation |
| `components/gossip/GossipSpread.tsx` | Infection-style gossip propagation SVG + membership state table |
| `components/repair/ReadRepairFlow.tsx` | 4-step interactive read repair stepper (Read → Detect Stale → Write Repair → Confirm) |
| `components/handoff/HintedHandoffViz.tsx` | Orbiting hint dots around coordinator + delivery animation on node recovery |
| `components/storage/WALViz.tsx` | Animated WAL log entries sliding in + disk write indicator + replay button |
| `components/simulation/PacketStorm.tsx` | Hundreds of animated dots visualizing high-throughput traffic storms |
| `components/vectorclock/VectorClockViz.tsx` | Vector clock matrix with conflict diff highlighting between concurrent writes |
| `components/merkle/MerkleTreeViz.tsx` | SVG Merkle tree with stale/syncing/synced node states + `buildDemoMerkleTree` helper |
| `components/layout/PageTransition.tsx` | AnimatePresence fade+slide wrapper for smooth page navigation |

### New Pages
| Route | Description |
|-------|-------------|
| `/visualizations` | All algorithm visualizations in one place with live interactive demo controls |

### Updated Files
| File | Changes |
|------|---------|
| `app/layout.tsx` | Added ThemeProvider + PageTransition wrappers |
| `app/globals.css` | Full dark/light CSS variable system, shimmer/glow keyframes, custom scrollbar |
| `components/layout/Sidebar.tsx` | Theme toggle button (Sun/Moon), keyboard shortcuts button, Visualizations nav link |
| `app/dashboard/page.tsx` | AnimatedCounter on KPI cards, HealthGauge widget, keyboard shortcut wiring, pulsing NodeDot |
| `app/simulation/page.tsx` | PacketStorm visualization fires when traffic generator buttons are clicked |

### Build Status
```
✓ Compiled successfully (Turbopack)
✓ TypeScript: 0 errors
✓ 10/10 pages generated
  / /cluster /dashboard /logs /metrics /ring /settings /simulation /visualizations /_not-found
```

## Quick Start

### Prerequisites
- Java 21+, Maven 3.9+
- Node.js 18+

### Backend
```bash
export JAVA_HOME=/path/to/jdk-21
cd DynamoLab/backend
mvn spring-boot:run
# Starts on http://localhost:8080
```

### Frontend
```bash
cd DynamoLab/frontend
npm install
npm run dev
# Opens on http://localhost:3000
```

### Docker (Full Stack)
```bash
docker-compose up
# Frontend: http://localhost:3000
# Backend API: http://localhost:8080
# H2 Console: http://localhost:8080/h2-console
```

## Architecture

### Backend (Spring Boot 3.x / Java 21)
```
com.dynamolab/
├── api/           REST controllers (Health, KV, Cluster, Ring, Conflicts, Config, Logs)
├── storage/       KeyValueStore with VersionedValues (ConcurrentHashMap)
├── cluster/       ClusterManager, 5 default nodes N1-N5
├── hashing/       ConsistentHashRing — SHA-1, 150 virtual nodes/physical node
├── replication/   ReplicaManager — async write propagation to N replicas
├── quorum/        QuorumManager — R/W quorum enforcement
├── vectorclock/   VectorClockEngine — BEFORE/AFTER/CONCURRENT detection
├── conflict/      ConflictDetector + ConflictResolver (LWW + manual)
├── gossip/        GossipService — periodic heartbeats to 3 random peers
├── failure/       FailureDetector — Phi Accrual state machine
├── handoff/       HintedHandoffManager — hints stored for DOWN nodes
├── repair/        ReadRepairService — background repair on stale reads
├── merkle/        MerkleTree + AntiEntropyService — Merkle-diff sync
├── wal/           WALManager — H2-backed write-ahead log
├── metrics/       MetricsCollector — every 100ms, WebSocket push every 500ms
├── simulation/    SimulationEngine — GENERATE_TRAFFIC, KILL_NODE, etc.
└── websocket/     STOMP over SockJS at /ws — 12 topics
```

### Frontend (Next.js 14 / TypeScript)
```
Pages:
  /dashboard    — KPI cards, mini cluster topology, quick actions
  /cluster      — ReactFlow node graph, gossip/replication animations
  /ring         — Consistent hash ring visualization
  /simulation   — Simulation console with traffic generator and parameter sliders
  /metrics      — Live Recharts dashboard (latency, throughput, replication lag)
  /logs         — Terminal-style event stream with filter/search/export
  /settings     — Configuration sliders, immediate effect
```

## WebSocket Topics

| Topic | Events |
|-------|--------|
| `/topic/metrics` | Live metrics every 500ms |
| `/topic/nodes` | Node state changes |
| `/topic/requests` | Request lifecycle |
| `/topic/gossip` | Gossip heartbeat events |
| `/topic/replication` | Replication events per key |
| `/topic/failures` | Failure/recovery state transitions |
| `/topic/hinted-handoff` | Hint store/deliver events |
| `/topic/read-repair` | Read repair events |
| `/topic/merkle` | Anti-entropy sync events |
| `/topic/logs` | All system events |
| `/topic/quorum` | Per-ACK quorum events |
| `/topic/simulation` | Simulation progress |

## REST API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/kv` | GET, POST | List/write key-value pairs |
| `/api/kv/{key}` | GET, DELETE | Read/delete a key |
| `/api/cluster/nodes` | GET, POST, DELETE | Cluster management |
| `/api/cluster/nodes/{id}/kill` | POST | Simulate node failure |
| `/api/cluster/nodes/{id}/restart` | POST | Simulate node recovery |
| `/api/ring` | GET | Hash ring info + vnode positions |
| `/api/ring/lookup?key=` | GET | Lookup responsible node for key |
| `/api/conflicts` | GET | List unresolved conflicts |
| `/api/conflicts/{id}/resolve` | POST | Resolve a conflict |
| `/api/metrics` | GET | Latest metrics snapshot |
| `/api/config` | GET, PUT | Read/update configuration |
| `/api/logs` | GET | Recent log entries |
| `/api/simulate/command` | POST | Run simulation command |
| `/api/wal/{nodeId}` | GET | WAL entries for a node |
| `/api/merkle/{nodeId}` | GET | Merkle tree for a node |

## Configuration Defaults

| Parameter | Default | Description |
|-----------|---------|-------------|
| Replication Factor (N) | 3 | Replicas per key |
| Read Quorum (R) | 2 | Min reads required |
| Write Quorum (W) | 2 | Min write ACKs required |
| Heartbeat Interval | 2000ms | Gossip frequency |
| Failure Timeout | 6000ms | Time before DEAD |
| Replication Delay | 50ms | Async replication lag |
| Virtual Nodes | 150 | Per physical node |

## Simulation Commands

Send to `POST /api/simulate/command` with `{type, params}`:

- `GENERATE_TRAFFIC` — `{count: 100|500|1000|5000}`
- `CONCURRENT_WRITES` — concurrent writes to same keys
- `KILL_NODE` — `{nodeId: "N1"}`
- `RESTART_NODE` — `{nodeId: "N1"}`
- `ADD_NODE` — add a new node + ring rebalance
- `REMOVE_NODE` — graceful node removal
- `SET_NETWORK_DELAY` — `{ms: 100}`
- `SET_PACKET_LOSS` — `{pct: 10}`
