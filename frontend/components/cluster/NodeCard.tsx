'use client';

import { Node } from '@/lib/types';
import { Activity, Server, AlertTriangle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const STATUS_CONFIG = {
  HEALTHY: { icon: Activity, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/30', dot: 'bg-green-400' },
  SUSPECT: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/30', dot: 'bg-yellow-400' },
  DEAD: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', dot: 'bg-red-400' },
};

interface NodeCardProps {
  node: Node;
  selected?: boolean;
  onClick?: () => void;
  onKill?: () => void;
  onRestart?: () => void;
}

export function NodeCard({ node, selected, onClick, onKill, onRestart }: NodeCardProps) {
  const cfg = STATUS_CONFIG[node.status] || STATUS_CONFIG.HEALTHY;
  const Icon = cfg.icon;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`relative cursor-pointer rounded-xl border p-4 transition-all ${cfg.bg} ${
        selected ? 'ring-2 ring-blue-500' : ''
      }`}
    >
      {/* Pulse dot for HEALTHY */}
      {node.status === 'HEALTHY' && (
        <span className="absolute top-3 right-3 flex h-2 w-2">
          <span className="animate-ping absolute h-full w-full rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
        </span>
      )}

      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${cfg.bg}`}>
          <Icon className={`w-4 h-4 ${cfg.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Server className="w-3 h-3 text-zinc-500" />
            <span className="text-sm font-semibold text-zinc-200">{node.name}</span>
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">{node.host}:{node.port}</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-zinc-500">Status</span>
          <div className={`font-medium ${cfg.color}`}>{node.status}</div>
        </div>
        <div>
          <span className="text-zinc-500">Keys</span>
          <div className="font-medium text-zinc-200">{node.keysStored ?? 0}</div>
        </div>
        {node.phiValue !== undefined && (
          <div>
            <span className="text-zinc-500">φ value</span>
            <div className={`font-medium ${node.phiValue > 8 ? 'text-red-400' : node.phiValue > 4 ? 'text-yellow-400' : 'text-zinc-300'}`}>
              {node.phiValue?.toFixed(2)}
            </div>
          </div>
        )}
        <div>
          <span className="text-zinc-500">Heartbeat</span>
          <div className="font-medium text-zinc-300 truncate">
            {node.lastHeartbeat ? new Date(node.lastHeartbeat).toLocaleTimeString() : '—'}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      {(onKill || onRestart) && (
        <div className="mt-3 flex gap-2" onClick={(e) => e.stopPropagation()}>
          {node.status !== 'DEAD' && onKill && (
            <button
              onClick={onKill}
              className="flex-1 py-1 text-xs rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-600/30 transition"
            >
              Kill
            </button>
          )}
          {node.status === 'DEAD' && onRestart && (
            <button
              onClick={onRestart}
              className="flex-1 py-1 text-xs rounded-lg bg-green-600/20 hover:bg-green-600/40 text-green-400 border border-green-600/30 transition"
            >
              Restart
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
