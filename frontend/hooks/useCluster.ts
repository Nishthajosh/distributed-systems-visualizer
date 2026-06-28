'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Node, GossipEvent, ReplicationEvent } from '@/lib/types';
import { api } from '@/lib/api';
import { subscribe } from '@/lib/websocket';
import { useAppStore } from '@/store/appStore';

export interface ReplicationPath {
  id: string;
  source: string;
  target: string;
  key: string;
  latencyMs: number;
  timestamp: string;
}

export interface GossipEdge {
  id: string;
  from: string;
  to: string;
  timestamp: string;
}

export function useCluster() {
  const { nodes, setNodes, updateNode } = useAppStore();
  const [replicationPaths, setReplicationPaths] = useState<ReplicationPath[]>([]);
  const [gossipEdges, setGossipEdges] = useState<GossipEdge[]>([]);
  const [loading, setLoading] = useState(true);

  // Initial load
  useEffect(() => {
    api.getNodes().then((n) => {
      setNodes(n as Node[]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [setNodes]);

  // Node state changes
  useEffect(() => {
    const unsub = subscribe('/topic/nodes', (data) => {
      const node = data as Node;
      if (node?.id) updateNode(node);
    });
    return unsub;
  }, [updateNode]);

  // Replication events
  useEffect(() => {
    const unsub = subscribe('/topic/replication', (data) => {
      const evt = data as ReplicationEvent;
      if (!evt?.source) return;
      const id = `${evt.source}-${evt.target}-${Date.now()}`;
      const path: ReplicationPath = {
        id, source: evt.source, target: evt.target,
        key: evt.key, latencyMs: evt.latencyMs, timestamp: evt.timestamp,
      };
      setReplicationPaths(prev => [...prev.slice(-20), path]);
      setTimeout(() => {
        setReplicationPaths(prev => prev.filter(p => p.id !== id));
      }, Math.max(1500, (evt.latencyMs ?? 0) + 500));
    });
    return unsub;
  }, []);

  // Gossip events
  useEffect(() => {
    const unsub = subscribe('/topic/gossip', (data) => {
      const evt = data as GossipEvent;
      if (!evt?.from) return;
      const id = `gossip-${evt.from}-${evt.to}-${Date.now()}`;
      const edge: GossipEdge = { id, from: evt.from, to: evt.to, timestamp: evt.timestamp };
      setGossipEdges(prev => [...prev.slice(-10), edge]);
      setTimeout(() => setGossipEdges(prev => prev.filter(e => e.id !== id)), 2000);
    });
    return unsub;
  }, []);

  const addNode = useCallback(async () => {
    await api.addNode();
    const updated = await api.getNodes();
    setNodes(updated as Node[]);
  }, [setNodes]);

  const killNode = useCallback(async (nodeId: string) => {
    await api.killNode(nodeId);
    updateNode({ id: nodeId, status: 'DEAD' });
  }, [updateNode]);

  const restartNode = useCallback(async (nodeId: string) => {
    await api.restartNode(nodeId);
    updateNode({ id: nodeId, status: 'HEALTHY' });
  }, [updateNode]);

  return { nodes, replicationPaths, gossipEdges, loading, addNode, killNode, restartNode };
}
