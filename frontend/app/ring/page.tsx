'use client';

import { useState, useEffect, useCallback } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import dynamic from 'next/dynamic';
import { api } from '@/lib/api';
import { RingInfo, Node } from '@/lib/types';
import { Search, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useAppStore } from '@/store/appStore';

// Dynamically import Three.js to avoid SSR issues
const RingVisualization = dynamic(
  () => import('@/components/ring/RingVisualization').then((m) => m.RingVisualization),
  { ssr: false, loading: () => (
    <div className="flex-1 flex items-center justify-center bg-zinc-950">
      <div className="text-zinc-500 text-sm animate-pulse">Loading 3D Ring...</div>
    </div>
  )}
);

const STATUS_COLORS: Record<string, string> = {
  HEALTHY: 'text-green-400',
  SUSPECT: 'text-yellow-400',
  DEAD: 'text-red-400',
};

export default function RingPage() {
  const { nodes } = useAppStore();
  const [ringInfo, setRingInfo] = useState<RingInfo | null>(null);
  const [showVNodes, setShowVNodes] = useState(false);
  const [lookupKey, setLookupKey] = useState('');
  const [lookupResult, setLookupResult] = useState<{ nodeId: string; theta: number; node: Node | null } | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  useEffect(() => {
    api.getRing().then((r) => setRingInfo(r as RingInfo)).catch(() => {});
  }, []);

  const refreshRing = useCallback(() => {
    api.getRing().then((r) => setRingInfo(r as RingInfo)).catch(() => {});
  }, []);

  const doLookup = useCallback(async () => {
    if (!lookupKey.trim()) return;
    setLookupLoading(true);
    try {
      const result = await api.ringLookup(lookupKey) as { primaryNode: string; successors: string[] };
      const ringNodes = ringInfo?.nodes ?? [];
      const idx = ringNodes.findIndex(n => n.id === result.primaryNode);
      const total = ringNodes.length;
      const theta = total > 0 ? (idx / total) * 2 * Math.PI : 0;
      const physicalNode = nodes.find(n => n.id === result.primaryNode) ?? null;
      setLookupResult({ nodeId: result.primaryNode, theta, node: physicalNode });
    } catch { /* */ } finally {
      setLookupLoading(false);
    }
  }, [lookupKey, ringInfo, nodes]);

  // Build vnode positions (theta per vnode)
  const vnodePositions = (ringInfo?.nodes ?? []).flatMap((n) => {
    const totalVnodes = ringInfo?.totalVnodes || 1;
    return (n.vnodePositions ?? []).map((pos: number) => ({
      nodeId: n.id,
      theta: (pos / totalVnodes) * 2 * Math.PI,
    }));
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <TopNav title="Consistent Hash Ring (3D)" />
      <div className="flex flex-1 overflow-hidden">
        {/* 3D Canvas */}
        <div className="flex-1 relative bg-zinc-950 rounded-lg m-4 mr-2 overflow-hidden border border-zinc-800">
          <RingVisualization
            nodes={nodes}
            vnodePositions={vnodePositions}
            showVNodes={showVNodes}
            lookupKey={lookupKey}
            lookupResult={lookupResult}
            onNodeClick={setSelectedNode}
          />

          {/* Controls overlay */}
          <div className="absolute top-4 left-4 flex gap-2">
            <button
              onClick={() => setShowVNodes(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800/80 backdrop-blur text-xs text-zinc-300 hover:text-white border border-zinc-700"
            >
              {showVNodes ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showVNodes ? 'Hide' : 'Show'} Virtual Nodes
            </button>
            <button
              onClick={refreshRing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800/80 backdrop-blur text-xs text-zinc-300 hover:text-white border border-zinc-700"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {/* Ring stats */}
          {ringInfo && (
            <div className="absolute bottom-4 left-4 flex gap-3">
              {[
                { label: 'Nodes', value: ringInfo.nodeCount },
                { label: 'V-Nodes/Node', value: ringInfo.vnodesPerNode },
                { label: 'Total V-Nodes', value: ringInfo.totalVnodes },
              ].map(s => (
                <div key={s.label} className="bg-zinc-900/80 backdrop-blur rounded-lg px-3 py-2 border border-zinc-800">
                  <div className="text-xs text-zinc-500">{s.label}</div>
                  <div className="text-sm font-bold text-zinc-200">{s.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="w-72 flex flex-col gap-3 p-4 pl-2 overflow-y-auto">
          {/* Key Lookup */}
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4">
            <h3 className="text-sm font-semibold text-zinc-200 mb-3">Key Lookup</h3>
            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                value={lookupKey}
                onChange={(e) => setLookupKey(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doLookup()}
                placeholder="Enter a key..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg pl-8 pr-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={doLookup}
              disabled={lookupLoading || !lookupKey.trim()}
              className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium transition"
            >
              {lookupLoading ? 'Looking up...' : '→ Find Responsible Node'}
            </button>
            {lookupResult && (
              <div className="mt-3 p-3 bg-zinc-800 rounded-lg text-xs">
                <div className="text-zinc-400 mb-1">Responsible Node</div>
                <div className="text-green-400 font-bold text-sm">{lookupResult.nodeId}</div>
                {lookupResult.node && (
                  <div className={`text-xs mt-1 ${STATUS_COLORS[lookupResult.node.status]}`}>
                    {lookupResult.node.status}
                  </div>
                )}
                <div className="text-zinc-500 mt-1">θ = {((lookupResult.theta / (2 * Math.PI)) * 360).toFixed(1)}°</div>
              </div>
            )}
          </div>

          {/* Node list */}
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 flex-1">
            <h3 className="text-sm font-semibold text-zinc-200 mb-3">Nodes on Ring</h3>
            <div className="space-y-2">
              {(ringInfo?.nodes ?? []).map((n) => (
                <div
                  key={n.id}
                  onClick={() => setSelectedNode(n.id)}
                  className={`p-2.5 rounded-lg cursor-pointer border transition text-xs ${
                    selectedNode === n.id
                      ? 'bg-blue-600/20 border-blue-600/50'
                      : 'bg-zinc-800 border-zinc-700 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-medium text-zinc-200">{n.id}</span>
                    <span className={`text-xs ${STATUS_COLORS[n.status] ?? 'text-zinc-400'}`}>{n.status}</span>
                  </div>
                  <div className="text-zinc-500">{n.vnodeCount} virtual nodes</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
