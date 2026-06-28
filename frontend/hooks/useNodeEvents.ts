'use client';

import { useState, useEffect } from 'react';
import { FailureEvent } from '@/lib/types';
import { subscribe } from '@/lib/websocket';

export interface HintedHandoffEvent {
  type: 'HINT_STORED' | 'HINT_DELIVERED';
  coordinator: string;
  targetNode: string;
  key: string;
  hintCount: number;
  timestamp: string;
}

export interface ReadRepairEvent {
  type: 'READ_REPAIR_TRIGGERED' | 'READ_REPAIR_COMPLETE';
  coordinatorNode: string;
  repairedNode: string;
  key: string;
  timestamp: string;
}

export function useNodeEvents() {
  const [failureEvents, setFailureEvents] = useState<FailureEvent[]>([]);
  const [handoffEvents, setHandoffEvents] = useState<HintedHandoffEvent[]>([]);
  const [repairEvents, setRepairEvents] = useState<ReadRepairEvent[]>([]);

  useEffect(() => {
    const unsub = subscribe('/topic/failures', (data) => {
      const evt = data as FailureEvent;
      if (evt?.type) setFailureEvents(prev => [evt, ...prev].slice(0, 50));
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = subscribe('/topic/hinted-handoff', (data) => {
      const evt = data as HintedHandoffEvent;
      if (!evt?.coordinator) return;
      setHandoffEvents(prev => [evt, ...prev].slice(0, 50));
      setTimeout(() => {
        setHandoffEvents(prev => prev.filter(e => e.timestamp !== evt.timestamp));
      }, 5000);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsub = subscribe('/topic/read-repair', (data) => {
      const evt = data as ReadRepairEvent;
      if (evt?.type) setRepairEvents(prev => [evt, ...prev].slice(0, 50));
    });
    return unsub;
  }, []);

  return { failureEvents, handoffEvents, repairEvents };
}
