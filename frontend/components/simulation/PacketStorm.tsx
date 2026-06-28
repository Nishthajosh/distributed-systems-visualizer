'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';

interface StormPacket {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  color: string;
}

interface PacketStormProps {
  total: number;
  processed: number;
  active: boolean;
  className?: string;
}

const COLORS = ['#3b82f6', '#22c55e', '#a78bfa', '#f97316', '#06b6d4'];

function randomInRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function PacketStorm({ total, processed, active, className = '' }: PacketStormProps) {
  const [stormPackets, setStormPackets] = useState<StormPacket[]>([]);
  const counterRef = useRef(0);
  const W = 380;
  const H = 200;

  useEffect(() => {
    if (!active) {
      setStormPackets([]);
      return;
    }
    const interval = setInterval(() => {
      const batch = Array.from({ length: 8 }, () => ({
        id: ++counterRef.current,
        x: randomInRange(40, W - 40),
        y: randomInRange(40, H - 40),
        tx: randomInRange(40, W - 40),
        ty: randomInRange(40, H - 40),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      }));
      setStormPackets(prev => [...prev, ...batch].slice(-80));
    }, 120);
    return () => clearInterval(interval);
  }, [active]);

  const pct = total > 0 ? (processed / total) * 100 : 0;
  const throughput = active ? Math.round(processed / Math.max(1, (Date.now() % 10000) / 1000)) : 0;

  return (
    <div className={`bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden ${className}`}>
      <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Zap className={`w-4 h-4 ${active ? 'text-yellow-400 animate-pulse' : 'text-zinc-600'}`} />
          <span className="text-sm font-semibold text-zinc-200">Packet Storm</span>
        </div>
        <span className="text-xs text-zinc-500 font-mono">{processed} / {total} requests</span>
      </div>

      {/* Storm canvas */}
      <div className="relative" style={{ width: W, height: H, background: active ? '#09090b' : '#18181b' }}>
        {active && (
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/30 to-zinc-950/80 pointer-events-none" />
        )}
        <svg width={W} height={H} className="absolute inset-0">
          <AnimatePresence>
            {stormPackets.map(p => (
              <motion.circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={3}
                fill={p.color}
                style={{ filter: `drop-shadow(0 0 3px ${p.color})` }}
                initial={{ opacity: 1, cx: p.x, cy: p.y }}
                animate={{ opacity: 0, cx: p.tx, cy: p.ty }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                onAnimationComplete={() => {
                  setStormPackets(prev => prev.filter(sp => sp.id !== p.id));
                }}
              />
            ))}
          </AnimatePresence>
        </svg>
        {!active && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-zinc-600 text-sm">Idle — generate traffic to start storm</span>
          </div>
        )}
      </div>

      {/* Progress */}
      <div className="px-5 py-3 border-t border-zinc-800">
        <div className="flex justify-between text-xs mb-2">
          <span className="text-zinc-400">{Math.round(pct)}% complete</span>
          {active && <span className="text-yellow-400">{throughput} rps</span>}
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-green-500 rounded-full"
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>
    </div>
  );
}
