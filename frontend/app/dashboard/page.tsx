'use client';

import { useEffect, useState } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import { Node, LogEntry } from '@/lib/types';
import { subscribe } from '@/lib/websocket';
import { Server, Database, Zap, Activity, BarChart2, Shield, Wrench, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { HealthGauge } from '@/components/ui/HealthGauge';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { KeyboardShortcutsOverlay } from '@/components/ui/KeyboardShortcutsOverlay';

import { LucideIcon } from 'lucide-react';

function KpiCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | number; sub?: string;
  icon: LucideIcon; color: string;
}) {
  const numVal = typeof value === 'string' ? parseFloat(value) : value;
  const isNumber = !isNaN(numVal);
  const suffix = typeof value === 'string' ? value.replace(/[\d.]/g, '') : '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.15 } }}
      className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 cursor-default relative overflow-hidden"
    >
      {/* Shimmer on hover */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full"
        whileHover={{ translateX: '200%' }}
        transition={{ duration: 0.5 }}
      />
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs text-zinc-400 font-medium uppercase tracking-wider">{label}</span>
        <div className={`p-1.5 rounded-lg ${color}`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <div className="text-2xl font-bold text-zinc-100">
        {isNumber ? (
          <AnimatedCounter value={numVal} suffix={suffix} decimals={suffix === ' rps' ? 1 : 0} />
        ) : (
          value
        )}
      </div>
      {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
    </motion.div>
  );
}

function NodeDot({ status }: { status: string }) {
  return (
    <div className="relative flex items-center justify-center">
      <div className={`w-3 h-3 rounded-full ${
        status === 'HEALTHY' ? 'bg-green-400' :
        status === 'SUSPECT' ? 'bg-yellow-400' : 'bg-red-400'
      }`} />
      {status === 'HEALTHY' && (
        <div className="absolute w-3 h-3 rounded-full bg-green-400 animate-ping opacity-60" />
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { metrics, logs } = useAppStore();
  const [nodes, setNodes] = useState<Node[]>([]);
  const [showShortcuts, setShowShortcuts] = useState(false);

  useEffect(() => {
    api.getNodes().then((n) => setNodes(n as Node[])).catch(() => {});
    const unsub = subscribe('/topic/nodes', () => {
      api.getNodes().then((n) => setNodes(n as Node[])).catch(() => {});
    });
    return unsub;
  }, []);

  const handleQuickAction = async (action: string) => {
    try {
      if (action === 'kill') {
        const healthy = nodes.filter(n => n.status === 'HEALTHY');
        if (healthy.length > 0) {
          await api.killNode(healthy[Math.floor(Math.random() * healthy.length)].id);
        }
      } else if (action === 'traffic') {
        await api.simulateCommand('GENERATE_TRAFFIC', { count: 100 });
      } else if (action === 'entropy') {
        await api.simulateCommand('GENERATE_TRAFFIC', { count: 50 });
      }
      api.getNodes().then((n) => setNodes(n as Node[])).catch(() => {});
    } catch (e) { console.error(e); }
  };

  useKeyboardShortcuts({
    onKillNode: () => handleQuickAction('kill'),
    onGenerate100: () => handleQuickAction('traffic'),
    onAntiEntropy: () => handleQuickAction('entropy'),
    onShowHelp: () => setShowShortcuts(v => !v),
  });

  const recentLogs = logs.slice(0, 20);
  const healthyCount = nodes.filter(n => n.status === 'HEALTHY').length;
  const totalCount = nodes.length || 1;
  const healthScore = Math.round(
    ((metrics?.quorumSuccessRate ?? 1) * 40) +
    ((healthyCount / totalCount) * 40) +
    (Math.min((metrics?.throughputRps ?? 0) / 100, 1) * 20)
  );

  return (
    <>
      <div className="flex flex-col flex-1">
        <TopNav title="Dashboard" />
        <div className="flex-1 p-6 space-y-6 overflow-auto">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <KpiCard label="Active Nodes" value={metrics?.activeNodes ?? nodes.filter(n=>n.status==='HEALTHY').length}
              icon={Server} color="bg-green-600" sub="of total cluster" />
            <KpiCard label="Failed Nodes" value={metrics?.failedNodes ?? nodes.filter(n=>n.status==='DEAD').length}
              icon={AlertTriangle} color="bg-red-600" sub="DEAD status" />
            <KpiCard label="Keys Stored" value={metrics?.keysStored ?? 0}
              icon={Database} color="bg-blue-600" sub="across all nodes" />
            <KpiCard label="Throughput" value={`${(metrics?.throughputRps ?? 0).toFixed(1)} rps`}
              icon={Zap} color="bg-purple-600" sub="requests/sec" />
            <KpiCard label="Quorum Success" value={`${((metrics?.quorumSuccessRate ?? 1) * 100).toFixed(0)}%`}
              icon={Shield} color="bg-cyan-600" sub="of all ops" />
            <KpiCard label="Read Repairs" value={metrics?.readRepairCount ?? 0}
              icon={Wrench} color="bg-orange-600" sub="background repairs" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cluster Topology */}
            <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-400" /> Cluster Topology
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {nodes.map((node) => (
                  <motion.div
                    key={node.id}
                    animate={{
                      scale: node.status === 'HEALTHY' ? [1, 1.02, 1] : 1,
                      borderColor: node.status === 'HEALTHY' ? '#22c55e' :
                        node.status === 'SUSPECT' ? '#eab308' : '#ef4444'
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="border rounded-lg p-3 flex flex-col items-center gap-2 cursor-default"
                    style={{ borderColor: node.status === 'HEALTHY' ? '#22c55e33' :
                      node.status === 'SUSPECT' ? '#eab30833' : '#ef444433' }}
                  >
                    <NodeDot status={node.status} />
                    <span className="text-xs font-bold text-zinc-200">{node.id}</span>
                    <span className="text-xs text-zinc-500">
                      <AnimatedCounter value={node.keysStored ?? 0} /> keys
                    </span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                      node.status === 'HEALTHY' ? 'bg-green-500/10 text-green-400' :
                      node.status === 'SUSPECT' ? 'bg-yellow-500/10 text-yellow-400' :
                      'bg-red-500/10 text-red-400'
                    }`}>{node.status}</span>
                  </motion.div>
                ))}
                {nodes.length === 0 && (
                  <div className="col-span-3 text-center text-zinc-600 text-sm py-6">
                    No nodes — start the backend to see the cluster
                  </div>
                )}
              </div>
            </div>

            {/* Health Gauge */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col items-center justify-center gap-4">
              <HealthGauge score={healthScore} size={140} />
              <div className="grid grid-cols-2 gap-3 w-full text-xs">
                <div className="bg-zinc-800 rounded-lg p-2">
                  <div className="text-zinc-500">Quorum Rate</div>
                  <div className="text-green-400 font-bold">
                    <AnimatedCounter value={(metrics?.quorumSuccessRate ?? 1) * 100} decimals={0} suffix="%" />
                  </div>
                </div>
                <div className="bg-zinc-800 rounded-lg p-2">
                  <div className="text-zinc-500">Node Health</div>
                  <div className="text-blue-400 font-bold">
                    <AnimatedCounter value={healthyCount} /><span className="text-zinc-500">/{totalCount}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Events */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-purple-400" /> Recent Events
              </h2>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                <AnimatePresence>
                  {recentLogs.map((log) => (
                    <motion.div
                      key={log.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-2 py-1.5 border-b border-zinc-800/50"
                    >
                      <span className={`text-xs px-1.5 py-0.5 rounded font-mono shrink-0 ${
                        log.type === 'WRITE' ? 'bg-green-500/10 text-green-400' :
                        log.type === 'READ' ? 'bg-blue-500/10 text-blue-400' :
                        log.type === 'FAILURE' ? 'bg-red-500/10 text-red-400' :
                        log.type === 'GOSSIP' ? 'bg-purple-500/10 text-purple-400' :
                        log.type === 'RECOVERY' ? 'bg-cyan-500/10 text-cyan-400' :
                        'bg-zinc-700 text-zinc-300'
                      }`}>{log.type}</span>
                      <span className="text-xs text-zinc-400 truncate">{log.message}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {recentLogs.length === 0 && (
                  <p className="text-xs text-zinc-500 text-center py-4">No events yet. Start the simulation!</p>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4">Quick Actions</h2>
              <p className="text-xs text-zinc-500 mb-4">Press <kbd className="bg-zinc-800 px-1 rounded text-zinc-400">?</kbd> for keyboard shortcuts</p>
              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={() => handleQuickAction('kill')}
                  className="px-4 py-2 rounded-lg bg-red-600/20 border border-red-600/40 text-red-400 text-sm hover:bg-red-600/30 transition"
                >
                  ☠ Kill Random Node <kbd className="ml-1 text-xs bg-red-900/50 px-1 rounded">K</kbd>
                </button>
                <button
                  onClick={() => handleQuickAction('traffic')}
                  className="px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-600/40 text-blue-400 text-sm hover:bg-blue-600/30 transition"
                >
                  ⚡ Generate 100 Requests <kbd className="ml-1 text-xs bg-blue-900/50 px-1 rounded">G</kbd>
                </button>
                <button
                  onClick={() => handleQuickAction('entropy')}
                  className="px-4 py-2 rounded-lg bg-purple-600/20 border border-purple-600/40 text-purple-400 text-sm hover:bg-purple-600/30 transition"
                >
                  🔄 Trigger Anti-Entropy <kbd className="ml-1 text-xs bg-purple-900/50 px-1 rounded">T</kbd>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <KeyboardShortcutsOverlay visible={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </>
  );
}

