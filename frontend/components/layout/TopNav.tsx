'use client';

import { useAppStore } from '@/store/appStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import { Wifi, WifiOff, Database, Server } from 'lucide-react';
import { cn } from '@/lib/utils';

export function TopNav({ title }: { title: string }) {
  const { metrics, wsConnected } = useAppStore();
  useWebSocket();

  return (
    <header className="h-14 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between px-6">
      <h1 className="text-base font-semibold text-zinc-100">{title}</h1>

      <div className="flex items-center gap-5">
        {metrics && (
          <>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Server className="w-3.5 h-3.5 text-green-400" />
              <span className="text-green-400 font-medium">{metrics.activeNodes}</span>
              <span>active</span>
              {metrics.failedNodes > 0 && (
                <>
                  <span className="text-red-400 font-medium ml-1">{metrics.failedNodes}</span>
                  <span>failed</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Database className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-blue-400 font-medium">{metrics.keysStored}</span>
              <span>keys</span>
            </div>
          </>
        )}

        <div className={cn(
          'flex items-center gap-2 text-xs px-2.5 py-1 rounded-full',
          wsConnected
            ? 'bg-green-500/10 text-green-400'
            : 'bg-red-500/10 text-red-400'
        )}>
          {wsConnected ? (
            <Wifi className="w-3 h-3" />
          ) : (
            <WifiOff className="w-3 h-3" />
          )}
          <span>{wsConnected ? 'Live' : 'Offline'}</span>
        </div>
      </div>
    </header>
  );
}
