'use client';

import { motion } from 'framer-motion';

interface TreeNode {
  id: string;
  hash: string;
  level: number;
  col: number;
  children?: string[];
  stale?: boolean;
  syncing?: boolean;
  synced?: boolean;
}

interface MerkleTreeVizProps {
  nodes: TreeNode[];
  antiEntropyActive?: boolean;
  className?: string;
}

const NODE_W = 80;
const NODE_H = 36;
const H_GAP = 20;
const V_GAP = 60;

function getPos(level: number, col: number, levelsCount: Record<number, number>) {
  const count = levelsCount[level] || 1;
  const totalW = count * (NODE_W + H_GAP) - H_GAP;
  const startX = 200 - totalW / 2;
  const x = startX + col * (NODE_W + H_GAP);
  const y = level * (NODE_H + V_GAP) + 10;
  return { x, y };
}

export function MerkleTreeViz({ nodes, antiEntropyActive = false, className = '' }: MerkleTreeVizProps) {
  const levelsCount: Record<number, number> = {};
  nodes.forEach(n => {
    levelsCount[n.level] = (levelsCount[n.level] || 0) + 1;
  });

  const positions: Record<string, { x: number; y: number }> = {};
  nodes.forEach(n => {
    positions[n.id] = getPos(n.level, n.col, levelsCount);
  });

  const maxLevel = Math.max(...nodes.map(n => n.level));
  const svgH = (maxLevel + 1) * (NODE_H + V_GAP) + 20;

  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200">Merkle Tree</h3>
        {antiEntropyActive && (
          <span className="text-xs text-orange-400 animate-pulse font-medium">⟳ Anti-entropy running</span>
        )}
      </div>

      <div className="overflow-x-auto">
        <svg width={400} height={svgH} className="mx-auto block">
          {/* Edges */}
          {nodes.map(n =>
            (n.children ?? []).map(childId => {
              const from = positions[n.id];
              const to = positions[childId];
              if (!from || !to) return null;
              return (
                <line
                  key={`${n.id}-${childId}`}
                  x1={from.x + NODE_W / 2}
                  y1={from.y + NODE_H}
                  x2={to.x + NODE_W / 2}
                  y2={to.y}
                  stroke="#3f3f46"
                  strokeWidth={1.5}
                />
              );
            })
          )}

          {/* Nodes */}
          {nodes.map(n => {
            const pos = positions[n.id];
            if (!pos) return null;
            const isStale = n.stale;
            const isSyncing = n.syncing;
            const isSynced = n.synced;

            const borderColor = isSynced ? '#22c55e' : isSyncing ? '#f97316' : isStale ? '#ef4444' : '#3b82f6';
            const fillColor = isSynced ? '#16a34a22' : isSyncing ? '#f9731622' : isStale ? '#ef444422' : '#1d4ed822';

            return (
              <g key={n.id}>
                <motion.rect
                  x={pos.x}
                  y={pos.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  fill={fillColor}
                  stroke={borderColor}
                  strokeWidth={isStale || isSyncing ? 2 : 1.5}
                  animate={{
                    stroke: borderColor,
                    fill: fillColor,
                    strokeOpacity: isSyncing ? [1, 0.4, 1] : 1,
                  }}
                  transition={{ duration: 0.8, repeat: isSyncing ? Infinity : 0 }}
                />
                <text
                  x={pos.x + NODE_W / 2}
                  y={pos.y + 13}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={8}
                >
                  {n.id}
                </text>
                <text
                  x={pos.x + NODE_W / 2}
                  y={pos.y + 26}
                  textAnchor="middle"
                  fill={isStale ? '#f87171' : isSynced ? '#4ade80' : '#60a5fa'}
                  fontSize={9}
                  fontFamily="monospace"
                >
                  {n.hash.slice(0, 8)}
                </text>
                {/* Sync particles */}
                {isSyncing && antiEntropyActive && (
                  <motion.circle
                    r={3}
                    fill="#f97316"
                    cx={pos.x + NODE_W / 2}
                    cy={pos.y}
                    animate={{ cy: [pos.y - 10, pos.y + NODE_H + 10], opacity: [1, 0] }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'easeIn' }}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 text-xs justify-center">
        {[
          { color: 'bg-blue-500', label: 'In sync' },
          { color: 'bg-red-500', label: 'Stale' },
          { color: 'bg-orange-500', label: 'Syncing' },
          { color: 'bg-green-500', label: 'Synced' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-sm ${item.color}`} />
            <span className="text-zinc-500">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Build a balanced Merkle tree for demo purposes
export function buildDemoMerkleTree(staleLeaves: string[] = []) {
  const leaves = ['L0', 'L1', 'L2', 'L3'];
  const hashes: Record<string, string> = {
    L0: '3fa41c2e', L1: 'a1b2c3d4', L2: '8f9e0d1c', L3: '5c6d7e8f',
    B0: 'hash_ab', B1: 'hash_cd',
    R: 'root_hash',
  };

  return [
    { id: 'R', hash: hashes.R, level: 0, col: 0, children: ['B0', 'B1'] },
    { id: 'B0', hash: hashes.B0, level: 1, col: 0, children: ['L0', 'L1'], stale: staleLeaves.includes('B0') },
    { id: 'B1', hash: hashes.B1, level: 1, col: 1, children: ['L2', 'L3'], stale: staleLeaves.includes('B1') },
    { id: 'L0', hash: hashes.L0, level: 2, col: 0, stale: staleLeaves.includes('L0') },
    { id: 'L1', hash: hashes.L1, level: 2, col: 1, stale: staleLeaves.includes('L1') },
    { id: 'L2', hash: hashes.L2, level: 2, col: 2, stale: staleLeaves.includes('L2') },
    { id: 'L3', hash: hashes.L3, level: 2, col: 3, stale: staleLeaves.includes('L3') },
  ];
}
