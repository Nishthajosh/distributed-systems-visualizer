'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface GossipNode {
  id: string;
  infected: boolean;
  x: number;
  y: number;
}

interface GossipSpreadProps {
  nodes: Array<{ id: string }>;
  activeEvents?: Array<{ from: string; to: string; id: string }>;
  className?: string;
}

function placeNodes(count: number, r: number): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count - Math.PI / 2;
    return { x: r + r * Math.cos(a), y: r + r * Math.sin(a) };
  });
}

export function GossipSpread({ nodes, activeEvents = [], className = '' }: GossipSpreadProps) {
  const [infectedIds, setInfectedIds] = useState<Set<string>>(new Set());
  const r = 80;
  const size = r * 2 + 20;
  const positions = placeNodes(nodes.length, r);

  useEffect(() => {
    if (activeEvents.length === 0) return;
    const newInfected = new Set(infectedIds);
    activeEvents.forEach(e => {
      newInfected.add(e.from);
      newInfected.add(e.to);
    });
    setInfectedIds(newInfected);
    // Decay after 3s
    const t = setTimeout(() => setInfectedIds(new Set()), 3000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEvents]);

  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200">Gossip Propagation</h3>
        <span className="text-xs text-purple-400 font-mono">
          {infectedIds.size}/{nodes.length} nodes updated
        </span>
      </div>

      <div className="relative mx-auto" style={{ width: size + 20, height: size + 20 }}>
        <svg width={size + 20} height={size + 20} className="absolute inset-0">
          {/* Active gossip edges */}
          {activeEvents.map((evt) => {
            const fi = nodes.findIndex(n => n.id === evt.from);
            const ti = nodes.findIndex(n => n.id === evt.to);
            if (fi < 0 || ti < 0) return null;
            const fp = positions[fi];
            const tp = positions[ti];
            return (
              <motion.line
                key={evt.id}
                x1={fp.x + 10}
                y1={fp.y + 10}
                x2={tp.x + 10}
                y2={tp.y + 10}
                stroke="#a78bfa"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.5, ease: 'easeInOut' }}
              />
            );
          })}
        </svg>

        {/* Node dots */}
        {nodes.map((node, i) => {
          const pos = positions[i];
          const infected = infectedIds.has(node.id);
          return (
            <div
              key={node.id}
              className="absolute flex flex-col items-center"
              style={{ left: pos.x, top: pos.y }}
            >
              <motion.div
                animate={{
                  scale: infected ? [1, 1.3, 1] : 1,
                  backgroundColor: infected ? '#7c3aed' : '#3f3f46',
                  boxShadow: infected ? '0 0 12px 4px rgba(167,139,250,0.5)' : 'none',
                }}
                transition={{ duration: 0.4 }}
                className="w-5 h-5 rounded-full border-2 border-purple-500/40 flex items-center justify-center"
              />
              <span className="text-xs text-zinc-500 mt-0.5 leading-none">{node.id}</span>
            </div>
          );
        })}
      </div>

      {/* Membership table */}
      <div className="mt-3">
        <div className="text-xs text-zinc-500 mb-2">Membership Table</div>
        <div className="space-y-1 max-h-28 overflow-y-auto">
          <AnimatePresence>
            {nodes.map((node) => {
              const infected = infectedIds.has(node.id);
              return (
                <motion.div
                  key={node.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`flex justify-between items-center text-xs px-2 py-1 rounded ${
                    infected ? 'bg-purple-500/10 border border-purple-500/20' : 'bg-zinc-800'
                  }`}
                >
                  <span className="font-mono text-zinc-300">{node.id}</span>
                  <span className={infected ? 'text-purple-400' : 'text-zinc-600'}>
                    {infected ? '● synced' : '○ stale'}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
