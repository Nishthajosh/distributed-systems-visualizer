'use client';

import { useState, useRef } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import { api } from '@/lib/api';
import { subscribe } from '@/lib/websocket';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Square, Zap, AlertTriangle, RotateCcw, Plus, Minus, Radio } from 'lucide-react';
import { PacketStorm } from '@/components/simulation/PacketStorm';

interface SimEvent {
  type: string;
  timestamp: string;
  [key: string]: unknown;
}

function Slider({ label, value, min, max, step = 1, onChange }: {
  label: string; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="text-zinc-200 font-medium">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-zinc-700 rounded-full appearance-none cursor-pointer accent-blue-500"
      />
    </div>
  );
}

export default function SimulationPage() {
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [params, setParams] = useState({
    replicationFactor: 3, readQuorum: 2, writeQuorum: 2,
    heartbeatIntervalMs: 2000, failureTimeoutMs: 6000,
    replicationDelayMs: 50, networkDelayMs: 0,
    packetLossPct: 0, requestRate: 10,
  });
  const [nodeId, setNodeId] = useState('N1');
  const [stormActive, setStormActive] = useState(false);
  const [stormTotal, setStormTotal] = useState(0);
  const [stormProcessed, setStormProcessed] = useState(0);
  const stormTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    api.getConfig().then((c) => setParams(c as typeof params)).catch(() => {});
    const unsub = subscribe('/topic/simulation', (data) => {
      setEvents(prev => [data as SimEvent, ...prev].slice(0, 50));
      // Count processed if storm is active
      setStormProcessed(prev => stormActive ? prev + 1 : prev);
    });
    return unsub;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateParam = async (key: string, value: number) => {
    setParams(prev => ({ ...prev, [key]: value }));
    await api.updateConfig({ [key]: value }).catch(() => {});
  };

  const cmd = async (type: string, cmdParams: Record<string, unknown> = {}) => {
    await api.simulateCommand(type, cmdParams).catch(() => {});
  };

  const launchStorm = async (count: number) => {
    setStormTotal(count);
    setStormProcessed(0);
    setStormActive(true);
    await cmd('GENERATE_TRAFFIC', { count });
    // Simulate progress
    let processed = 0;
    if (stormTimerRef.current) clearInterval(stormTimerRef.current);
    stormTimerRef.current = setInterval(() => {
      processed += Math.floor(count / 20);
      setStormProcessed(Math.min(processed, count));
      if (processed >= count) {
        clearInterval(stormTimerRef.current!);
        setTimeout(() => setStormActive(false), 1000);
      }
    }, 200);
  };

  return (
    <div className="flex flex-col flex-1">
      <TopNav title="Simulation Console" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls */}
          <div className="lg:col-span-2 space-y-4">
            {/* Traffic Controls */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-400" /> Traffic Generator
              </h2>
              <div className="flex gap-3 flex-wrap">
                {[100, 500, 1000, 5000].map((count) => (
                  <button key={count} onClick={() => launchStorm(count)}
                    className="px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-600/40 text-blue-400 text-sm hover:bg-blue-600/30 transition">
                    ⚡ {count} requests
                  </button>
                ))}
                <button onClick={() => cmd('CONCURRENT_WRITES')}
                  className="px-4 py-2 rounded-lg bg-purple-600/20 border border-purple-600/40 text-purple-400 text-sm hover:bg-purple-600/30">
                  <Radio className="w-4 h-4 inline mr-1" /> Concurrent Writes
                </button>
              </div>
            </div>

            {/* Packet Storm Visualization */}
            <PacketStorm
              total={stormTotal}
              processed={stormProcessed}
              active={stormActive}
            />

            {/* Node Controls */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-400" /> Node Controls
              </h2>
              <div className="flex gap-3 flex-wrap items-center">
                <select value={nodeId} onChange={(e) => setNodeId(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:border-blue-500">
                  {['N1','N2','N3','N4','N5','N6','N7','N8','N9','N10'].map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button onClick={() => cmd('KILL_NODE', { nodeId })}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600/20 border border-red-600/40 text-red-400 text-sm hover:bg-red-600/30">
                  <Square className="w-3.5 h-3.5" /> Kill Node
                </button>
                <button onClick={() => cmd('RESTART_NODE', { nodeId })}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600/20 border border-green-600/40 text-green-400 text-sm hover:bg-green-600/30">
                  <RotateCcw className="w-3.5 h-3.5" /> Restart Node
                </button>
                <button onClick={() => cmd('ADD_NODE', {})}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600/20 border border-cyan-600/40 text-cyan-400 text-sm hover:bg-cyan-600/30">
                  <Plus className="w-3.5 h-3.5" /> Add Node
                </button>
                <button onClick={() => cmd('REMOVE_NODE', { nodeId })}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-700/50 border border-zinc-600 text-zinc-300 text-sm hover:bg-zinc-700">
                  <Minus className="w-3.5 h-3.5" /> Remove Node
                </button>
              </div>
            </div>

            {/* Parameters */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-300 mb-5">System Parameters</h2>
              <div className="grid grid-cols-2 gap-5">
                <Slider label="Replication Factor" value={params.replicationFactor} min={1} max={5}
                  onChange={(v) => updateParam('replicationFactor', v)} />
                <Slider label="Read Quorum (R)" value={params.readQuorum} min={1} max={5}
                  onChange={(v) => updateParam('readQuorum', v)} />
                <Slider label="Write Quorum (W)" value={params.writeQuorum} min={1} max={5}
                  onChange={(v) => updateParam('writeQuorum', v)} />
                <Slider label="Heartbeat Interval (ms)" value={params.heartbeatIntervalMs} min={100} max={5000} step={100}
                  onChange={(v) => updateParam('heartbeatIntervalMs', v)} />
                <Slider label="Failure Timeout (ms)" value={params.failureTimeoutMs} min={1000} max={30000} step={1000}
                  onChange={(v) => updateParam('failureTimeoutMs', v)} />
                <Slider label="Replication Delay (ms)" value={params.replicationDelayMs} min={0} max={500} step={10}
                  onChange={(v) => updateParam('replicationDelayMs', v)} />
                <Slider label="Network Delay (ms)" value={params.networkDelayMs} min={0} max={200} step={5}
                  onChange={(v) => updateParam('networkDelayMs', v)} />
                <Slider label="Packet Loss %" value={params.packetLossPct} min={0} max={50}
                  onChange={(v) => updateParam('packetLossPct', v)} />
                <Slider label="Request Rate (rps)" value={params.requestRate} min={1} max={1000} step={10}
                  onChange={(v) => updateParam('requestRate', v)} />
              </div>
            </div>
          </div>

          {/* Event feed */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-zinc-300 mb-4 flex items-center gap-2">
              <Play className="w-4 h-4 text-green-400" /> Simulation Events
            </h2>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              <AnimatePresence>
                {events.map((evt, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-2.5 rounded-lg bg-zinc-800/50 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-blue-400 font-medium">{evt.type}</span>
                      <span className="text-zinc-600">
                        {new Date(evt.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    {Object.entries(evt)
                      .filter(([k]) => !['type', 'timestamp'].includes(k))
                      .slice(0, 3)
                      .map(([k, v]) => (
                        <div key={k} className="text-zinc-500">
                          {k}: <span className="text-zinc-300">{String(v)}</span>
                        </div>
                      ))}
                  </motion.div>
                ))}
              </AnimatePresence>
              {events.length === 0 && (
                <p className="text-xs text-zinc-500 text-center py-8">
                  Run a simulation to see events here
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
