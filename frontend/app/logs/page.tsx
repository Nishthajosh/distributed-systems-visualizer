'use client';

import { useState, useEffect, useRef } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import { LogEntry } from '@/lib/types';
import { Download, Search, Pause, Play } from 'lucide-react';

const TYPE_COLORS: Record<string, string> = {
  WRITE: 'text-green-400',
  READ: 'text-blue-400',
  GOSSIP: 'text-purple-400',
  REPAIR: 'text-orange-400',
  READ_REPAIR: 'text-orange-400',
  FAILURE: 'text-red-400',
  RECOVERY: 'text-cyan-400',
  REPLICATION: 'text-yellow-400',
  QUORUM: 'text-pink-400',
  CONFLICT: 'text-red-300',
  CLUSTER: 'text-zinc-300',
  SIMULATION: 'text-indigo-400',
  HINTED_HANDOFF: 'text-teal-400',
  MERKLE: 'text-violet-400',
  DELETE: 'text-red-300',
};

const FILTERS = ['ALL', 'WRITE', 'READ', 'GOSSIP', 'REPAIR', 'FAILURE', 'RECOVERY', 'REPLICATION'];

export default function LogsPage() {
  const { logs: wsLogs } = useAppStore();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [paused, setPaused] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getLogs(200).then((l) => setLogs(l as LogEntry[])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!paused) {
      setLogs((prev) => {
        const merged = [...wsLogs, ...prev];
        const seen = new Set<string>();
        return merged.filter(l => {
          if (seen.has(l.id)) return false;
          seen.add(l.id);
          return true;
        }).slice(0, 1000);
      });
    }
  }, [wsLogs, paused]);

  const filtered = logs.filter((l) => {
    const matchType = filter === 'ALL' || l.type === filter || l.type?.includes(filter);
    const matchSearch = !search || l.message?.toLowerCase().includes(search.toLowerCase()) ||
      l.nodeId?.includes(search) || l.key?.includes(search);
    return matchType && matchSearch;
  });

  const exportLogs = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `dynamolab-logs-${Date.now()}.json`; a.click();
  };

  return (
    <div className="flex flex-col flex-1">
      <TopNav title="Event Terminal" />
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        {/* Controls */}
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search logs..."
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md text-xs transition ${
                  filter === f
                    ? 'bg-blue-600/30 border border-blue-600/50 text-blue-300'
                    : 'bg-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}>{f}</button>
            ))}
          </div>
          <button onClick={() => setPaused(p => !p)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs ${
              paused ? 'bg-yellow-600/20 border border-yellow-600/40 text-yellow-400' :
              'bg-zinc-800 text-zinc-400'
            }`}>
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button onClick={exportLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 text-xs hover:text-zinc-200">
            <Download className="w-3 h-3" /> Export
          </button>
          <span className="text-xs text-zinc-500">{filtered.length} entries</span>
        </div>

        {/* Terminal */}
        <div className="flex-1 bg-zinc-950 rounded-xl border border-zinc-800 overflow-y-auto p-4 font-mono text-xs">
          {filtered.map((log, i) => (
            <div key={log.id || i} className="flex gap-2 py-0.5 hover:bg-zinc-900/50 rounded px-1">
              <span className="text-zinc-600 shrink-0 w-20">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              <span className={`shrink-0 w-16 font-medium ${TYPE_COLORS[log.type] || 'text-zinc-400'}`}>
                [{log.type?.slice(0, 6)}]
              </span>
              {log.nodeId && (
                <span className="text-zinc-500 shrink-0 w-8">{log.nodeId}</span>
              )}
              <span className="text-zinc-300">{log.message}</span>
              {log.key && (
                <span className="text-zinc-500 ml-1">key={log.key}</span>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="text-zinc-500 text-center py-16">
              No events yet. Start simulation to generate events.
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
