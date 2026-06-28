'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

interface QuorumAnimationProps {
  operation: 'read' | 'write';
  required: number;
  acks: number;
  failed?: boolean;
  nodeIds?: string[];
  className?: string;
}

export function QuorumAnimation({ operation, required, acks, failed = false, nodeIds = [], className = '' }: QuorumAnimationProps) {
  const filled = Math.min(acks, required);
  const success = acks >= required && !failed;

  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200">
          {operation === 'write' ? '✍ Write' : '📖 Read'} Quorum
        </h3>
        <span className="text-xs text-zinc-500 font-mono">
          W={required}
        </span>
      </div>

      {/* ACK progress */}
      <div className="flex items-center gap-3 mb-4">
        {Array.from({ length: required }).map((_, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0, opacity: 0 }}
            animate={{
              scale: i < filled ? 1 : 0.7,
              opacity: 1,
            }}
            transition={{ delay: i * 0.15, type: 'spring', stiffness: 400 }}
            className={`flex-1 h-10 rounded-lg border-2 flex items-center justify-center text-xs font-bold transition-all ${
              i < filled
                ? 'bg-green-500/20 border-green-500 text-green-400'
                : 'bg-zinc-800 border-zinc-700 text-zinc-600'
            }`}
          >
            {i < filled ? (
              <CheckCircle className="w-4 h-4" />
            ) : (
              <Clock className="w-4 h-4" />
            )}
          </motion.div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1">
          <span className="text-zinc-400">{filled}/{required} ACKs received</span>
          {nodeIds.slice(0, filled).map((id) => (
            <span key={id} className="text-green-400 font-mono">{id}</span>
          ))}
        </div>
        <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${failed ? 'bg-red-500' : 'bg-green-500'}`}
            initial={{ width: 0 }}
            animate={{ width: `${(filled / required) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Result banner */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 px-3 py-2 bg-green-500/15 border border-green-500/30 rounded-lg"
          >
            <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
            <span className="text-green-400 font-semibold text-sm">QUORUM SUCCESS ✓</span>
          </motion.div>
        )}
        {failed && (
          <motion.div
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: [0, -4, 4, -4, 4, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="flex items-center gap-2 px-3 py-2 bg-red-500/15 border border-red-500/30 rounded-lg"
          >
            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="text-red-400 font-semibold text-sm">QUORUM FAILED</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Compact quorum indicator for embedding in dashboards
export function QuorumIndicator({ acks, required, failed }: { acks: number; required: number; failed?: boolean }) {
  const pct = Math.min((acks / required) * 100, 100);
  const color = failed ? 'bg-red-500' : acks >= required ? 'bg-green-500' : 'bg-blue-500';

  return (
    <div className="flex items-center gap-2">
      <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>
      <span className="text-xs text-zinc-400 font-mono">{acks}/{required}</span>
    </div>
  );
}
