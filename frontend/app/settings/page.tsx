'use client';

import { useState, useEffect } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import { api } from '@/lib/api';
import { Config } from '@/lib/types';
import { Save, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function SettingRow({ label, desc, value, min, max, step = 1, onChange }: {
  label: string; desc: string; value: number; min: number; max: number;
  step?: number; onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-6 py-4 border-b border-zinc-800">
      <div className="flex-1">
        <div className="text-sm font-medium text-zinc-200">{label}</div>
        <div className="text-xs text-zinc-500 mt-0.5">{desc}</div>
      </div>
      <div className="flex items-center gap-3 w-64">
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="flex-1 accent-blue-500" />
        <input type="number" min={min} max={max} step={step} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-sm text-zinc-200 focus:outline-none focus:border-blue-500 text-right" />
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [config, setConfig] = useState<Config>({
    replicationFactor: 3, readQuorum: 2, writeQuorum: 2,
    heartbeatIntervalMs: 2000, failureTimeoutMs: 6000,
    replicationDelayMs: 50, networkDelayMs: 0,
    packetLossPct: 0, requestRate: 10,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.getConfig().then((c) => setConfig(c as Config)).catch(() => {});
  }, []);

  const save = async () => {
    try {
      await api.updateConfig(config as unknown as Record<string, number>);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) { console.error(e); }
  };

  const set = (key: keyof Config) => (v: number) => setConfig(prev => ({ ...prev, [key]: v }));

  return (
    <div className="flex flex-col flex-1">
      <TopNav title="Settings" />
      <div className="flex-1 p-6 overflow-auto max-w-3xl">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-zinc-200">Cluster Configuration</h2>
              <p className="text-xs text-zinc-400 mt-0.5">All settings take effect immediately</p>
            </div>
            <button onClick={save}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 transition">
              <Save className="w-4 h-4" />
              Save Changes
            </button>
          </div>

          <SettingRow label="Replication Factor (N)" desc="Number of replicas for each key"
            value={config.replicationFactor} min={1} max={5} onChange={set('replicationFactor')} />
          <SettingRow label="Read Quorum (R)" desc="Minimum replicas to acknowledge a read"
            value={config.readQuorum} min={1} max={5} onChange={set('readQuorum')} />
          <SettingRow label="Write Quorum (W)" desc="Minimum replicas to acknowledge a write"
            value={config.writeQuorum} min={1} max={5} onChange={set('writeQuorum')} />
          <SettingRow label="Heartbeat Interval (ms)" desc="Gossip heartbeat frequency"
            value={config.heartbeatIntervalMs} min={100} max={5000} step={100} onChange={set('heartbeatIntervalMs')} />
          <SettingRow label="Failure Timeout (ms)" desc="Time before a node is marked DEAD"
            value={config.failureTimeoutMs} min={1000} max={30000} step={1000} onChange={set('failureTimeoutMs')} />
          <SettingRow label="Replication Delay (ms)" desc="Simulated async replication lag"
            value={config.replicationDelayMs} min={0} max={500} step={10} onChange={set('replicationDelayMs')} />
          <SettingRow label="Network Delay (ms)" desc="Simulated network latency"
            value={config.networkDelayMs} min={0} max={200} step={5} onChange={set('networkDelayMs')} />
          <SettingRow label="Packet Loss (%)" desc="Simulated packet drop rate"
            value={config.packetLossPct} min={0} max={50} onChange={set('packetLossPct')} />
          <SettingRow label="Request Rate (rps)" desc="Simulated request rate"
            value={config.requestRate} min={1} max={1000} step={10} onChange={set('requestRate')} />
        </div>

        {/* Docker info */}
        <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-zinc-300 mb-4">Deployment</h2>
          <div className="bg-zinc-950 rounded-lg p-4 font-mono text-xs text-zinc-300">
            <div className="text-zinc-500 mb-2"># Start full stack</div>
            <div>cd DynamoLab && docker-compose up</div>
            <div className="mt-2 text-zinc-500"># Frontend: http://localhost:3000</div>
            <div className="text-zinc-500"># Backend: http://localhost:8080</div>
            <div className="text-zinc-500"># H2 Console: http://localhost:8080/h2-console</div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {saved && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 right-6 flex items-center gap-2 bg-green-600 text-white px-4 py-3 rounded-xl shadow-lg"
          >
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">Settings saved!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
