'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface VectorClockVizProps {
  nodeIds: string[];
  clocks: Record<string, Record<string, number>>;
  changedCell?: { nodeId: string; key: string };
  conflicts?: Array<{
    id: string;
    versionA: { nodeId: string; clock: Record<string, number>; value: string };
    versionB: { nodeId: string; clock: Record<string, number>; value: string };
  }>;
  className?: string;
}

export function VectorClockViz({ nodeIds, clocks, changedCell, conflicts = [], className = '' }: VectorClockVizProps) {
  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <h3 className="text-sm font-semibold text-zinc-200 mb-4">Vector Clocks</h3>

      {/* Clock matrix */}
      <div className="overflow-x-auto">
        <table className="text-xs w-full">
          <thead>
            <tr>
              <th className="text-left text-zinc-500 pb-2 pr-3">Node</th>
              {nodeIds.map(id => (
                <th key={id} className="text-center text-zinc-500 pb-2 px-2">{id}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {nodeIds.map(rowId => (
              <tr key={rowId}>
                <td className="pr-3 py-1 font-bold text-blue-400 font-mono">{rowId}</td>
                {nodeIds.map(colId => {
                  const val = clocks[rowId]?.[colId] ?? 0;
                  const isChanged = changedCell?.nodeId === rowId && changedCell?.key === colId;
                  return (
                    <td key={colId} className="text-center px-2 py-1">
                      <motion.span
                        animate={{
                          color: isChanged ? '#f97316' : '#d4d4d8',
                          scale: isChanged ? [1, 1.3, 1] : 1,
                        }}
                        transition={{ duration: 0.4 }}
                        className="font-mono font-bold inline-block"
                      >
                        {val}
                      </motion.span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Conflicts */}
      {conflicts.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-semibold text-orange-400 mb-2">⚡ Concurrent Conflicts</div>
          <AnimatePresence>
            {conflicts.map(c => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-3 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg"
              >
                <div className="flex gap-3">
                  {/* Version A */}
                  <div className="flex-1 bg-zinc-800 rounded p-2 text-xs">
                    <div className="text-orange-400 font-bold mb-1">{c.versionA.nodeId}</div>
                    <div className="text-zinc-300 font-mono mb-1">{c.versionA.value}</div>
                    <div className="text-zinc-600 text-xs">
                      {Object.entries(c.versionA.clock).map(([k, v]) => `${k}:${v}`).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center text-orange-400 text-xs font-bold">↔</div>
                  {/* Version B */}
                  <div className="flex-1 bg-zinc-800 rounded p-2 text-xs">
                    <div className="text-orange-400 font-bold mb-1">{c.versionB.nodeId}</div>
                    <div className="text-zinc-300 font-mono mb-1">{c.versionB.value}</div>
                    <div className="text-zinc-600 text-xs">
                      {Object.entries(c.versionB.clock).map(([k, v]) => `${k}:${v}`).join(', ')}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
