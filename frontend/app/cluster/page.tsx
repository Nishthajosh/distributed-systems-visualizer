'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import ReactFlow, {
  Background,
  Controls,
  Node as RFNode,
  Edge,
  useNodesState,
  useEdgesState,
  NodeProps,
  Handle,
  Position,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useCluster } from '@/hooks/useCluster';
import { NodeCard } from '@/components/cluster/NodeCard';
import { Node } from '@/lib/types';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const STATUS_GLOW: Record<string, string> = {
  HEALTHY: 'drop-shadow(0 0 10px #22c55e)',
  SUSPECT: 'drop-shadow(0 0 10px #eab308)',
  DEAD: 'drop-shadow(0 0 10px #ef4444)',
};

const STATUS_FILL: Record<string, string> = {
  HEALTHY: '#22c55e',
  SUSPECT: '#eab308',
  DEAD: '#ef4444',
};

// Hexagonal custom node
function HexNode({ data }: NodeProps) {
  const node = data.node as Node;
  const fill = STATUS_FILL[node.status] ?? '#94a3b8';
  const glow = STATUS_GLOW[node.status] ?? '';
  const size = 56;
  const hex = useMemo(() => {
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * i - 30);
      return `${size / 2 + (size / 2) * Math.cos(a)},${size / 2 + (size / 2) * Math.sin(a)}`;
    }).join(' ');
    return pts;
  }, []);

  return (
    <div style={{ width: size, height: size, filter: glow, cursor: 'pointer' }}>
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <polygon points={hex} fill={fill + '22'} stroke={fill} strokeWidth={2} />
        <text x={size / 2} y={size / 2 - 4} textAnchor="middle" fill={fill} fontSize={11} fontWeight="bold">{node.id}</text>
        <text x={size / 2} y={size / 2 + 10} textAnchor="middle" fill="#94a3b8" fontSize={9}>{node.status}</text>
      </svg>
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </div>
  );
}

const nodeTypes = { hexNode: HexNode };

// Build RF nodes/edges from cluster state
function buildGraph(nodes: Node[], replicationEdges: string[][], gossipEdges: string[][]) {
  const count = nodes.length;
  const cx = 300, cy = 250, r = 180;
  const rfNodes: RFNode[] = nodes.map((n, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    return {
      id: n.id,
      type: 'hexNode',
      position: { x: cx + r * Math.cos(angle) - 28, y: cy + r * Math.sin(angle) - 28 },
      data: { node: n },
    };
  });

  const rfEdges: Edge[] = [];

  // Replication edges (solid animated)
  replicationEdges.forEach(([src, tgt], i) => {
    rfEdges.push({
      id: `rep-${src}-${tgt}-${i}`,
      source: src, target: tgt,
      animated: true,
      style: { stroke: '#22c55e', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#22c55e' },
    });
  });

  // Gossip edges (dashed)
  gossipEdges.forEach(([src, tgt], i) => {
    rfEdges.push({
      id: `gossip-${src}-${tgt}-${i}`,
      source: src, target: tgt,
      animated: true,
      style: { stroke: '#a78bfa', strokeWidth: 1.5, strokeDasharray: '4,4' },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#a78bfa' },
    });
  });

  // Base mesh edges (thin, static)
  nodes.forEach((n, i) => {
    const next = nodes[(i + 1) % count];
    rfEdges.push({
      id: `mesh-${n.id}-${next.id}`,
      source: n.id, target: next.id,
      style: { stroke: '#3f3f46', strokeWidth: 1 },
    });
  });

  return { rfNodes, rfEdges };
}

export default function ClusterPage() {
  const { nodes, replicationPaths, gossipEdges: gossipEvts, killNode, restartNode } = useCluster();
  const [rfNodes, setRfNodes, onNodesChange] = useNodesState([]);
  const [rfEdges, setRfEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  useEffect(() => {
    const repEdges = replicationPaths.map(p => [p.source, p.target]);
    const gossEdges = gossipEvts.map(e => [e.from, e.to]);
    const { rfNodes: n, rfEdges: e } = buildGraph(nodes, repEdges, gossEdges);
    setRfNodes(n);
    setRfEdges(e);
  }, [nodes, replicationPaths, gossipEvts, setRfNodes, setRfEdges]);

  const onNodeClick = useCallback((_: unknown, n: RFNode) => {
    const node = nodes.find(nd => nd.id === n.id);
    setSelectedNode(node ?? null);
  }, [nodes]);

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <TopNav title="Cluster Topology" />
      <div className="flex flex-1 overflow-hidden gap-4 p-4">
        {/* ReactFlow Graph */}
        <div className="flex-1 bg-zinc-950 rounded-xl border border-zinc-800 overflow-hidden">
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            fitView
            className="bg-zinc-950"
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#3f3f46" gap={24} size={1} />
            <Controls className="!bg-zinc-800 !border-zinc-700" />
          </ReactFlow>
        </div>

        {/* Side panel */}
        <div className="w-72 flex flex-col gap-3 overflow-y-auto">
          {/* Legend */}
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4">
            <h3 className="text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide">Legend</h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2"><span className="w-8 h-0.5 bg-green-500 block" />Replication (animated)</div>
              <div className="flex items-center gap-2"><span className="w-8 border-t-2 border-dashed border-purple-400 block" />Gossip (dashed)</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500 block" />Healthy Node</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-500 block" />Suspect Node</div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500 block" />Dead Node</div>
            </div>
          </div>

          {/* Live events */}
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 flex-1">
            <h3 className="text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide">
              Live Events {replicationPaths.length > 0 && <span className="text-green-400">({replicationPaths.length} active)</span>}
            </h3>
            <div className="space-y-1.5 text-xs">
              {replicationPaths.slice(0, 8).map((p) => (
                <div key={p.id} className="p-2 bg-zinc-800 rounded-lg">
                  <span className="text-green-400 font-medium">REP</span>
                  <span className="text-zinc-400 mx-1">{p.source} → {p.target}</span>
                  <span className="text-zinc-500 text-xs">{p.key}</span>
                </div>
              ))}
              {gossipEvts.slice(0, 5).map((g) => (
                <div key={g.id} className="p-2 bg-zinc-800 rounded-lg">
                  <span className="text-purple-400 font-medium">GOSSIP</span>
                  <span className="text-zinc-400 mx-1">{g.from} → {g.to}</span>
                </div>
              ))}
              {replicationPaths.length === 0 && gossipEvts.length === 0 && (
                <div className="text-zinc-600 py-4 text-center">No active events</div>
              )}
            </div>
          </div>

          {/* Node cards */}
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4">
            <h3 className="text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide">Nodes</h3>
            <div className="space-y-2">
              {nodes.map(n => (
                <NodeCard
                  key={n.id}
                  node={n}
                  selected={selectedNode?.id === n.id}
                  onClick={() => setSelectedNode(n)}
                  onKill={() => killNode(n.id)}
                  onRestart={() => restartNode(n.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Node detail panel */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            className="absolute right-4 top-20 bottom-4 w-80 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl p-4 overflow-y-auto z-10"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-zinc-200">Node: {selectedNode.id}</h3>
              <button onClick={() => setSelectedNode(null)} className="text-zinc-500 hover:text-zinc-300">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Name', selectedNode.name],
                  ['Host', `${selectedNode.host}:${selectedNode.port}`],
                  ['Status', selectedNode.status],
                  ['Keys', selectedNode.keysStored ?? 0],
                  ['φ value', selectedNode.phiValue?.toFixed(2) ?? '—'],
                ].map(([k, v]) => (
                  <div key={String(k)} className="bg-zinc-800 rounded-lg p-2">
                    <div className="text-xs text-zinc-500">{k}</div>
                    <div className="text-xs font-medium text-zinc-200">{String(v)}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
