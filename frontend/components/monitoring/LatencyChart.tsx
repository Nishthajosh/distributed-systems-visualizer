'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useMemo } from 'react';
import { Metrics } from '@/lib/types';

interface LatencyDataPoint {
  time: string;
  read: number;
  write: number;
}

interface LatencyChartProps {
  history: Metrics[];
  maxPoints?: number;
}

export function LatencyChart({ history, maxPoints = 60 }: LatencyChartProps) {
  const data: LatencyDataPoint[] = useMemo(() => {
    return history.slice(-maxPoints).map((m) => ({
      time: new Date(m.timestamp).toLocaleTimeString(),
      read: Math.round(m.readLatencyMs ?? 0),
      write: Math.round(m.writeLatencyMs ?? 0),
    }));
  }, [history, maxPoints]);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
        <XAxis
          dataKey="time"
          tick={{ fontSize: 10, fill: '#71717a' }}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#71717a' }}
          tickLine={false}
          axisLine={false}
          unit="ms"
        />
        <Tooltip
          contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8 }}
          labelStyle={{ color: '#a1a1aa', fontSize: 11 }}
          itemStyle={{ fontSize: 11 }}
        />
        <Legend
          iconSize={8}
          wrapperStyle={{ fontSize: 11, color: '#a1a1aa' }}
        />
        <Line
          type="monotone"
          dataKey="read"
          name="Read Latency"
          stroke="#60a5fa"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="write"
          name="Write Latency"
          stroke="#34d399"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
