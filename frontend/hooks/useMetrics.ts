'use client';

import { useEffect, useState } from 'react';
import { Metrics } from '@/lib/types';
import { subscribe } from '@/lib/websocket';
import { api } from '@/lib/api';

export function useMetrics() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [history, setHistory] = useState<Metrics[]>([]);

  useEffect(() => {
    // Fetch initial
    api.getMetrics().then((m) => {
      if (m) setMetrics(m as Metrics);
    }).catch(() => {});

    // Subscribe to updates
    const unsub = subscribe('/topic/metrics', (data) => {
      const m = data as Metrics;
      setMetrics(m);
      setHistory((prev) => [...prev.slice(-59), m]);
    });

    return unsub;
  }, []);

  return { metrics, history };
}
