'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HardDrive, Clock } from 'lucide-react';

interface WALEntry {
  id: string;
  ts: string;
  op: 'PUT' | 'DELETE' | 'REPLAY';
  key: string;
  replaying?: boolean;
}

interface WALVizProps {
  nodeId?: string;
  initialEntries?: WALEntry[];
  className?: string;
}

function fmtTime() {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

const OP_COLORS: Record<string, string> = {
  PUT: 'text-green-400 bg-green-500/10',
  DELETE: 'text-red-400 bg-red-500/10',
  REPLAY: 'text-yellow-400 bg-yellow-500/10',
};

export function WALViz({ nodeId = 'N1', initialEntries = [], className = '' }: WALVizProps) {
  const [entries, setEntries] = useState<WALEntry[]>(initialEntries);
  const [writing, setWriting] = useState(false);
  const [replaying, setReplaying] = useState(false);

  const addEntry = (op: 'PUT' | 'DELETE') => {
    const key = `key-${Math.floor(Math.random() * 100)}`;
    const id = `wal-${Date.now()}`;
    setWriting(true);
    setTimeout(() => {
      setEntries(prev => [{ id, ts: fmtTime(), op, key }, ...prev].slice(0, 12));
      setWriting(false);
    }, 300);
  };

  const startReplay = () => {
    setReplaying(true);
    entries.forEach((e, i) => {
      setTimeout(() => {
        setEntries(prev =>
          prev.map(en => en.id === e.id ? { ...en, replaying: true } : en)
        );
      }, i * 300);
    });
    setTimeout(() => {
      setEntries(prev => prev.map(en => ({ ...en, replaying: false })));
      setReplaying(false);
    }, entries.length * 300 + 600);
  };

  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-cyan-400" />
          WAL — {nodeId}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => addEntry('PUT')}
            className="text-xs px-2 py-1 rounded-lg bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30 transition"
          >
            + PUT
          </button>
          <button
            onClick={() => addEntry('DELETE')}
            className="text-xs px-2 py-1 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition"
          >
            + DEL
          </button>
          <button
            onClick={startReplay}
            disabled={replaying || entries.length === 0}
            className="text-xs px-2 py-1 rounded-lg bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 hover:bg-yellow-500/30 disabled:opacity-40 transition"
          >
            ↺ Replay
          </button>
        </div>
      </div>

      {/* Disk icon with write animation */}
      <div className="flex items-center gap-3 mb-3 px-2">
        <div className="relative">
          <HardDrive className={`w-8 h-8 ${writing ? 'text-cyan-400' : 'text-zinc-600'} transition-colors`} />
          {writing && (
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-cyan-400"
              initial={{ scale: 0.5, opacity: 1 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          )}
        </div>
        <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-cyan-500 rounded-full"
            animate={{ width: `${Math.min((entries.length / 12) * 100, 100)}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <span className="text-xs text-zinc-500">{entries.length}/12</span>
      </div>

      {/* WAL entries */}
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        <AnimatePresence>
          {entries.map((entry) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono transition-all ${
                entry.replaying ? 'bg-yellow-500/10 border border-yellow-500/30' : 'bg-zinc-800'
              }`}
            >
              <Clock className="w-3 h-3 text-zinc-600 shrink-0" />
              <span className="text-zinc-500 shrink-0">{entry.ts}</span>
              <span className={`px-1 rounded text-xs shrink-0 ${OP_COLORS[entry.op] ?? ''}`}>{entry.op}</span>
              <span className="text-zinc-300 truncate">{entry.key}</span>
              {entry.replaying && (
                <motion.span
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                  className="text-yellow-400 ml-auto shrink-0"
                >
                  ↻
                </motion.span>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {entries.length === 0 && (
          <div className="text-xs text-zinc-600 text-center py-4">WAL is empty — add entries above</div>
        )}
      </div>
    </div>
  );
}
