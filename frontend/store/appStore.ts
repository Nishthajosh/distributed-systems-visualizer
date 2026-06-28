'use client';

import { create } from 'zustand';
import { Metrics, Node, LogEntry } from '@/lib/types';

interface AppState {
  nodes: Node[];
  setNodes: (nodes: Node[]) => void;
  updateNode: (node: Partial<Node> & { id: string }) => void;

  metrics: Metrics | null;
  setMetrics: (metrics: Metrics) => void;

  logs: LogEntry[];
  addLog: (log: LogEntry) => void;

  wsConnected: boolean;
  setWsConnected: (connected: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  nodes: [],
  setNodes: (nodes) => set({ nodes }),
  updateNode: (update) =>
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === update.id ? { ...n, ...update } : n)),
    })),

  metrics: null,
  setMetrics: (metrics) => set({ metrics }),

  logs: [],
  addLog: (log) =>
    set((state) => ({
      logs: [log, ...state.logs].slice(0, 500),
    })),

  wsConnected: false,
  setWsConnected: (wsConnected) => set({ wsConnected }),
}));
