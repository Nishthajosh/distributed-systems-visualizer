'use client';

import { TopNav } from '@/components/layout/TopNav';
import { useMetrics } from '@/hooks/useMetrics';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar
} from 'recharts';
import { Metrics } from '@/lib/types';

function MetricCard({ label, value, unit, color }: { label: string; value: string | number; unit?: string; color: string }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
      <div className="text-xs text-zinc-400 mb-1">{label}</div>
      <div className="text-2xl font-bold" style={{ color }}>
        {value}<span className="text-sm text-zinc-400 ml-1">{unit}</span>
      </div>
    </div>
  );
}

export default function MetricsPage() {
  const { metrics, history } = useMetrics();

  const chartData = history.slice(-60).map((m, i) => ({
    t: i,
    readLatency: +m.readLatencyMs.toFixed(1),
    writeLatency: +m.writeLatencyMs.toFixed(1),
    throughput: +m.throughputRps.toFixed(1),
    replag: +m.replicationLagMs.toFixed(1),
    quorum: +(m.quorumSuccessRate * 100).toFixed(0),
  }));

  const nodeData = metrics ? Object.values(metrics.perNode) : [];

  return (
    <div className="flex flex-col flex-1">
      <TopNav title="Metrics Dashboard" />
      <div className="flex-1 p-6 overflow-auto space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <MetricCard label="Read Latency" value={(metrics?.readLatencyMs ?? 0).toFixed(1)} unit="ms" color="#3b82f6" />
          <MetricCard label="Write Latency" value={(metrics?.writeLatencyMs ?? 0).toFixed(1)} unit="ms" color="#8b5cf6" />
          <MetricCard label="Throughput" value={(metrics?.throughputRps ?? 0).toFixed(1)} unit="rps" color="#22c55e" />
          <MetricCard label="Quorum Success" value={((metrics?.quorumSuccessRate ?? 1) * 100).toFixed(0)} unit="%" color="#f59e0b" />
          <MetricCard label="Read Repairs" value={metrics?.readRepairCount ?? 0} color="#f97316" />
          <MetricCard label="Hints Stored" value={metrics?.hintedHandoffCount ?? 0} color="#ec4899" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Latency chart */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-300 mb-4">Read/Write Latency (ms)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="t" tick={{ fill: '#71717a', fontSize: 10 }} />
                <YAxis tick={{ fill: '#71717a', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="readLatency" stroke="#3b82f6" dot={false} name="Read" strokeWidth={2} />
                <Line type="monotone" dataKey="writeLatency" stroke="#8b5cf6" dot={false} name="Write" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Throughput */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-300 mb-4">Throughput (req/s)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData.slice(-30)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="t" tick={{ fill: '#71717a', fontSize: 10 }} />
                <YAxis tick={{ fill: '#71717a', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', fontSize: 12 }} />
                <Bar dataKey="throughput" fill="#22c55e" radius={[2, 2, 0, 0]} name="RPS" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Replication lag */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-300 mb-4">Replication Lag (ms)</h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="t" tick={{ fill: '#71717a', fontSize: 10 }} />
                <YAxis tick={{ fill: '#71717a', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', fontSize: 12 }} />
                <Area type="monotone" dataKey="replag" stroke="#f59e0b" fill="#f59e0b20" name="Lag" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Per-node CPU */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-300 mb-4">Per-Node Resource Usage</h3>
            <div className="space-y-3">
              {nodeData.map((n) => (
                <div key={n.nodeId} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400 font-medium">{n.nodeId}</span>
                    <span className={`${n.status === 'HEALTHY' ? 'text-green-400' : 'text-red-400'}`}>
                      {n.status}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full transition-all"
                          style={{ width: `${n.cpuSimPct}%` }} />
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">CPU {n.cpuSimPct.toFixed(0)}%</div>
                    </div>
                    <div className="flex-1">
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 rounded-full transition-all"
                          style={{ width: `${n.memorySimPct}%` }} />
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">MEM {n.memorySimPct.toFixed(0)}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
