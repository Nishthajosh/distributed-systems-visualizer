'use client';

import { motion } from 'framer-motion';

interface HeartbeatPulseProps {
  x: number;
  y: number;
  status: 'HEALTHY' | 'SUSPECT' | 'DEAD';
  size?: number;
}

const COLORS = {
  HEALTHY: '#22c55e',
  SUSPECT: '#eab308',
  DEAD: '#ef4444',
};

export function HeartbeatPulse({ x, y, status, size = 28 }: HeartbeatPulseProps) {
  if (status === 'DEAD') {
    return (
      <motion.g>
        {/* Flat line for dead node */}
        <motion.line
          x1={x - size / 2}
          y1={y}
          x2={x + size / 2}
          y2={y}
          stroke="#ef4444"
          strokeWidth={2}
          strokeOpacity={0.5}
        />
      </motion.g>
    );
  }

  const color = COLORS[status] || COLORS.HEALTHY;
  const pulses = [1, 2, 3];

  return (
    <g>
      {pulses.map((i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          fill="none"
          stroke={color}
          strokeWidth={1.5}
          initial={{ r: size * 0.3, opacity: 0.8 }}
          animate={{ r: size * 0.9, opacity: 0 }}
          transition={{
            duration: 2,
            repeat: Infinity,
            delay: i * 0.6,
            ease: 'easeOut',
          }}
        />
      ))}
      {/* Inner stable dot */}
      <circle cx={x} cy={y} r={4} fill={color} opacity={0.9} />
    </g>
  );
}

// Overlay version for use in ReactFlow / absolute positioned contexts
interface HeartbeatOverlayProps {
  nodes: Array<{
    id: string;
    x: number;
    y: number;
    status: 'HEALTHY' | 'SUSPECT' | 'DEAD';
  }>;
  width: number;
  height: number;
}

export function HeartbeatOverlay({ nodes, width, height }: HeartbeatOverlayProps) {
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={width}
      height={height}
      style={{ zIndex: 5 }}
    >
      {nodes.map((node) => (
        <HeartbeatPulse
          key={node.id}
          x={node.x}
          y={node.y}
          status={node.status}
        />
      ))}
    </svg>
  );
}
