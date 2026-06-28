'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface Packet {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  type: 'read' | 'write' | 'repair' | 'gossip' | 'failure' | 'recovery' | 'hint';
  label?: string;
}

const PACKET_COLORS: Record<string, string> = {
  read: '#3b82f6',
  write: '#22c55e',
  repair: '#f97316',
  gossip: '#a78bfa',
  failure: '#ef4444',
  recovery: '#06b6d4',
  hint: '#eab308',
};

interface PacketDotProps {
  packet: Packet;
  onDone: (id: string) => void;
}

function PacketDot({ packet, onDone }: PacketDotProps) {
  const color = PACKET_COLORS[packet.type] || '#fff';
  const dx = packet.toX - packet.fromX;
  const dy = packet.toY - packet.fromY;
  // Bezier control point: perpendicular offset
  const mx = (packet.fromX + packet.toX) / 2;
  const my = (packet.fromY + packet.toY) / 2;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const cpx = mx - (dy / len) * 50;
  const cpy = my + (dx / len) * 50;

  const pathD = `M ${packet.fromX} ${packet.fromY} Q ${cpx} ${cpy} ${packet.toX} ${packet.toY}`;

  return (
    <motion.g
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onAnimationComplete={() => onDone(packet.id)}
    >
      {/* Trail path */}
      <motion.path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeOpacity={0.3}
        strokeDasharray="4 4"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
      />
      {/* Glowing dot */}
      <motion.circle
        r={5}
        fill={color}
        filter={`drop-shadow(0 0 4px ${color})`}
        animate={{
          offsetDistance: ['0%', '100%'],
        }}
        style={{
          offsetPath: `path("${pathD.replace(/"/g, "'")}")`,
          offsetRotate: '0deg',
        }}
        transition={{ duration: 0.8, ease: 'easeInOut' }}
        onAnimationComplete={() => onDone(packet.id)}
      />
    </motion.g>
  );
}

interface PacketFlowProps {
  packets: Packet[];
  width: number;
  height: number;
  onPacketDone?: (id: string) => void;
}

export function PacketFlow({ packets, width, height, onPacketDone }: PacketFlowProps) {
  const handleDone = (id: string) => {
    onPacketDone?.(id);
  };

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      width={width}
      height={height}
      style={{ zIndex: 20 }}
    >
      <AnimatePresence>
        {packets.map(p => (
          <PacketDot key={p.id} packet={p} onDone={handleDone} />
        ))}
      </AnimatePresence>
    </svg>
  );
}

// Helper hook to manage packets
export function usePacketFlow() {
  const [packets, setPackets] = useState<Packet[]>([]);
  const counterRef = useRef(0);

  const spawnPacket = (p: Omit<Packet, 'id'>) => {
    const id = `pkt-${++counterRef.current}`;
    setPackets(prev => [...prev.slice(-30), { ...p, id }]);
    // Auto-cleanup after animation
    setTimeout(() => {
      setPackets(prev => prev.filter(px => px.id !== id));
    }, 1200);
  };

  const removePacket = (id: string) => {
    setPackets(prev => prev.filter(p => p.id !== id));
  };

  return { packets, spawnPacket, removePacket };
}
