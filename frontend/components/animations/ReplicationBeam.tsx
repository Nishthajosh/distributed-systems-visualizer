'use client';

import { motion } from 'framer-motion';

interface ReplicationBeamProps {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  phase: 'propagating' | 'acked' | 'complete';
  id: string;
}

const PHASE_COLORS = {
  propagating: '#3b82f6',
  acked: '#22c55e',
  complete: '#6b7280',
};

export function ReplicationBeam({ fromX, fromY, toX, toY, phase, id }: ReplicationBeamProps) {
  const color = PHASE_COLORS[phase];
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const mx = (fromX + toX) / 2;
  const my = (fromY + toY) / 2;
  const cpx = mx - (dy / len) * 40;
  const cpy = my + (dx / len) * 40;
  const pathD = `M ${fromX} ${fromY} Q ${cpx} ${cpy} ${toX} ${toY}`;

  return (
    <g key={id}>
      {/* Glow beam */}
      <motion.path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeOpacity={0.2}
        initial={{ pathLength: 0, opacity: 0.6 }}
        animate={{ pathLength: 1, opacity: phase === 'complete' ? 0 : 0.3 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
      {/* Main beam */}
      <motion.path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={2}
        initial={{ pathLength: 0, opacity: 1 }}
        animate={{ pathLength: 1, opacity: phase === 'complete' ? 0 : 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
      {/* Leading dot */}
      {phase !== 'complete' && (
        <motion.circle
          r={4}
          fill={color}
          style={{
            filter: `drop-shadow(0 0 6px ${color})`,
            offsetPath: `path("${pathD.replace(/"/g, "'")}")`,
            offsetRotate: '0deg',
          }}
          animate={{ offsetDistance: ['0%', '100%'] }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      )}
    </g>
  );
}
