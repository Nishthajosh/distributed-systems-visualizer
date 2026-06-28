const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`API error ${res.status}: ${err}`);
  }
  return res.json();
}

export const api = {
  health: () => apiFetch('/api/health'),

  // KV
  kvPut: (key: string, value: string, nodeId?: string) =>
    apiFetch('/api/kv', { method: 'POST', body: JSON.stringify({ key, value, nodeId }) }),
  kvGet: (key: string) => apiFetch(`/api/kv/${encodeURIComponent(key)}`),
  kvDelete: (key: string) => apiFetch(`/api/kv/${encodeURIComponent(key)}`, { method: 'DELETE' }),
  kvGetAll: () => apiFetch('/api/kv'),

  // Cluster
  getNodes: () => apiFetch('/api/cluster/nodes'),
  addNode: (nodeId?: string) =>
    apiFetch('/api/cluster/nodes', { method: 'POST', body: JSON.stringify({ nodeId }) }),
  removeNode: (nodeId: string) =>
    apiFetch(`/api/cluster/nodes/${nodeId}`, { method: 'DELETE' }),
  killNode: (nodeId: string) =>
    apiFetch(`/api/cluster/nodes/${nodeId}/kill`, { method: 'POST' }),
  restartNode: (nodeId: string) =>
    apiFetch(`/api/cluster/nodes/${nodeId}/restart`, { method: 'POST' }),

  // Ring
  getRing: () => apiFetch('/api/ring'),
  ringLookup: (key: string) => apiFetch(`/api/ring/lookup?key=${encodeURIComponent(key)}`),

  // Conflicts
  getConflicts: () => apiFetch('/api/conflicts'),
  resolveConflict: (id: string, strategy: string, mergedValue?: string) =>
    apiFetch(`/api/conflicts/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ strategy, mergedValue }),
    }),

  // Metrics
  getMetrics: () => apiFetch('/api/metrics'),

  // Config
  getConfig: () => apiFetch('/api/config'),
  updateConfig: (config: Record<string, number>) =>
    apiFetch('/api/config', { method: 'PUT', body: JSON.stringify(config) }),

  // Logs
  getLogs: (limit = 100, type = '', nodeId = '') =>
    apiFetch(`/api/logs?limit=${limit}&type=${type}&nodeId=${nodeId}`),

  // Simulation
  simulateCommand: (type: string, params: Record<string, unknown> = {}) =>
    apiFetch('/api/simulate/command', { method: 'POST', body: JSON.stringify({ type, params }) }),

  // Merkle
  getMerkle: (nodeId: string) => apiFetch(`/api/merkle/${nodeId}`),

  // WAL
  getWal: (nodeId: string) => apiFetch(`/api/wal/${nodeId}`),
};
