'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribe, isConnected } from '@/lib/websocket';
import { useAppStore } from '@/store/appStore';

export function useWebSocket() {
  const { setMetrics, addLog, updateNode, setWsConnected } = useAppStore();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const unsubscribers: Array<() => void> = [];

    const metricsSub = subscribe('/topic/metrics', (data) => {
      setMetrics(data as Parameters<typeof setMetrics>[0]);
    });

    const nodesSub = subscribe('/topic/nodes', (data: unknown) => {
      const event = data as { nodeId: string; status: string };
      if (event?.nodeId) {
        updateNode({ id: event.nodeId, status: event.status as 'HEALTHY' | 'SUSPECT' | 'DEAD' });
      }
    });

    const logsSub = subscribe('/topic/logs', (data) => {
      addLog(data as Parameters<typeof addLog>[0]);
    });

    unsubscribers.push(metricsSub, nodesSub, logsSub);

    const checkInterval = setInterval(() => {
      const conn = isConnected();
      setConnected(conn);
      setWsConnected(conn);
    }, 1000);

    return () => {
      unsubscribers.forEach((fn) => fn());
      clearInterval(checkInterval);
    };
  }, [setMetrics, addLog, updateNode, setWsConnected]);

  return { connected };
}
