'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Inbox, ArrowRight, CheckCircle } from 'lucide-react';

interface HintedHandoffVizProps {
  coordinator: string;
  targetNode: string;
  hintsCount: number;
  targetStatus: 'DEAD' | 'HEALTHY';
  delivering?: boolean;
  className?: string;
}

export function HintedHandoffViz({
  coordinator,
  targetNode,
  hintsCount,
  targetStatus,
  delivering = false,
  className = '',
}: HintedHandoffVizProps) {
  const orbits = Math.min(hintsCount, 8);
  const delivered = delivering && targetStatus === 'HEALTHY';

  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          <Inbox className="w-4 h-4 text-yellow-400" />
          Hinted Handoff
        </h3>
        {hintsCount > 0 && (
          <motion.span
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 font-bold"
          >
            HINTS: {hintsCount}
          </motion.span>
        )}
      </div>

      {/* Visual layout: coordinator ↔ target */}
      <div className="flex items-center justify-around mb-5">
        {/* Coordinator node with orbiting hints */}
        <div className="flex flex-col items-center gap-2">
          <div className="relative w-16 h-16">
            <div className="w-16 h-16 rounded-full bg-zinc-800 border-2 border-blue-500/60 flex items-center justify-center">
              <span className="text-xs font-bold text-blue-400">{coordinator}</span>
            </div>
            {/* Orbiting dots */}
            {Array.from({ length: orbits }).map((_, i) => {
              const angle = (360 / orbits) * i;
              return (
                <motion.div
                  key={i}
                  className="absolute w-2 h-2 rounded-full bg-yellow-400"
                  style={{ top: '50%', left: '50%', marginTop: -4, marginLeft: -4 }}
                  animate={{
                    transform: [
                      `rotate(${angle}deg) translateX(26px)`,
                      `rotate(${angle + 360}deg) translateX(26px)`,
                    ],
                    opacity: delivering ? [1, 0] : 1,
                  }}
                  transition={{
                    transform: { duration: 3, repeat: Infinity, ease: 'linear' },
                    opacity: { duration: 0.8, delay: i * 0.1 },
                  }}
                />
              );
            })}
          </div>
          <span className="text-xs text-zinc-400">Coordinator</span>
        </div>

        {/* Arrow */}
        <motion.div
          animate={{ x: delivering ? [0, 8, 0] : 0, opacity: delivering ? 1 : 0.4 }}
          transition={{ duration: 0.6, repeat: delivering ? Infinity : 0 }}
        >
          <ArrowRight className={`w-6 h-6 ${delivering ? 'text-yellow-400' : 'text-zinc-600'}`} />
        </motion.div>

        {/* Target node */}
        <div className="flex flex-col items-center gap-2">
          <motion.div
            animate={{
              borderColor: targetStatus === 'DEAD' ? '#ef4444' : '#22c55e',
              opacity: targetStatus === 'DEAD' ? 0.5 : 1,
              scale: delivered ? [1, 1.1, 1] : 1,
            }}
            transition={{ scale: { duration: 0.3 } }}
            className="w-16 h-16 rounded-full bg-zinc-800 border-2 flex items-center justify-center"
          >
            <span className={`text-xs font-bold ${targetStatus === 'DEAD' ? 'text-red-400' : 'text-green-400'}`}>
              {targetNode}
            </span>
          </motion.div>
          <span className={`text-xs ${targetStatus === 'DEAD' ? 'text-red-400' : 'text-green-400'}`}>
            {targetStatus === 'DEAD' ? 'OFFLINE' : 'RECOVERED'}
          </span>
        </div>
      </div>

      {/* Delivery status */}
      <AnimatePresence>
        {delivered && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2 px-3 py-2 bg-green-500/10 border border-green-500/30 rounded-lg"
          >
            <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
            <span className="text-xs text-green-400 font-medium">
              {hintsCount} hints delivered to {targetNode} after recovery
            </span>
          </motion.div>
        )}
        {!delivering && hintsCount > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-xs text-zinc-500 text-center py-2"
          >
            Waiting for {targetNode} to recover before delivering hints...
          </motion.div>
        )}
        {hintsCount === 0 && (
          <div className="text-xs text-zinc-600 text-center py-2">No pending hints</div>
        )}
      </AnimatePresence>
    </div>
  );
}
