'use client';

import { motion } from 'framer-motion';

interface Props {
  score: number; // 0-100
  size?: number;
  strokeWidth?: number;
}

function getColor(score: number) {
  if (score >= 80) return '#22c55e';
  if (score >= 50) return '#eab308';
  return '#ef4444';
}

export function HealthGauge({ score, size = 120, strokeWidth = 10 }: Props) {
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const half = circumference / 2; // we only show top 270deg arc
  const arcLength = (3 / 4) * circumference;
  const dashOffset = arcLength - (score / 100) * arcLength;
  const color = getColor(score);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-[135deg]">
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#3f3f46"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
          />
          {/* Progress */}
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
            initial={{ strokeDashoffset: arcLength }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold" style={{ color }}>{Math.round(score)}</span>
          <span className="text-xs text-zinc-500">/ 100</span>
        </div>
      </div>
      <span className="text-xs text-zinc-400 font-medium">Cluster Health</span>
    </div>
  );
}

// Smaller inline version
export function HealthBar({ score }: { score: number }) {
  const color = getColor(score);
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </div>
      <span className="text-xs font-medium" style={{ color }}>{Math.round(score)}%</span>
    </div>
  );
}
