'use client';

import { useState, useCallback } from 'react';
import { api } from '@/lib/api';

export type SimCommand =
  | 'GENERATE_TRAFFIC'
  | 'CONCURRENT_WRITES'
  | 'KILL_NODE'
  | 'RESTART_NODE'
  | 'ADD_NODE'
  | 'REMOVE_NODE'
  | 'SET_NETWORK_DELAY'
  | 'SET_PACKET_LOSS';

export interface SimulationState {
  running: boolean;
  command: SimCommand | null;
  progress: number;
  error: string | null;
}

export function useSimulation() {
  const [state, setState] = useState<SimulationState>({
    running: false,
    command: null,
    progress: 0,
    error: null,
  });

  const send = useCallback(async (type: SimCommand, params: Record<string, unknown> = {}) => {
    setState({ running: true, command: type, progress: 0, error: null });
    try {
      await api.simulateCommand(type, params);
      setState(prev => ({ ...prev, running: false, progress: 100 }));
    } catch (e) {
      setState(prev => ({ ...prev, running: false, error: String(e) }));
    }
  }, []);

  const generateTraffic = useCallback((count: number) =>
    send('GENERATE_TRAFFIC', { count }), [send]);

  const concurrentWrites = useCallback(() =>
    send('CONCURRENT_WRITES', {}), [send]);

  const killNode = useCallback((nodeId: string) =>
    send('KILL_NODE', { nodeId }), [send]);

  const restartNode = useCallback((nodeId: string) =>
    send('RESTART_NODE', { nodeId }), [send]);

  const addNode = useCallback(() =>
    send('ADD_NODE', {}), [send]);

  const removeNode = useCallback((nodeId: string) =>
    send('REMOVE_NODE', { nodeId }), [send]);

  const setNetworkDelay = useCallback((ms: number) =>
    send('SET_NETWORK_DELAY', { ms }), [send]);

  const setPacketLoss = useCallback((pct: number) =>
    send('SET_PACKET_LOSS', { pct }), [send]);

  const reset = useCallback(() =>
    setState({ running: false, command: null, progress: 0, error: null }), []);

  return {
    state,
    generateTraffic,
    concurrentWrites,
    killNode,
    restartNode,
    addNode,
    removeNode,
    setNetworkDelay,
    setPacketLoss,
    reset,
  };
}
