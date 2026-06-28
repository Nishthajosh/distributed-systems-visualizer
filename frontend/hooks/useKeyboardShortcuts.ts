'use client';

import { useEffect } from 'react';

export interface ShortcutConfig {
  onKillNode: () => void;
  onRestartNode: () => void;
  onGenerate100: () => void;
  onAntiEntropy: () => void;
  onTogglePause: () => void;
  onNavigate: (page: number) => void;
  onShowHelp: () => void;
}

const PAGES = ['/dashboard', '/cluster', '/ring', '/simulation', '/metrics', '/logs', '/settings'];

export function useKeyboardShortcuts(config: Partial<ShortcutConfig> = {}) {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag)) return;

      switch (e.key.toLowerCase()) {
        case 'k':
          config.onKillNode?.();
          break;
        case 'r':
          config.onRestartNode?.();
          break;
        case 'g':
          config.onGenerate100?.();
          break;
        case 't':
          config.onAntiEntropy?.();
          break;
        case ' ':
          e.preventDefault();
          config.onTogglePause?.();
          break;
        case '?':
          config.onShowHelp?.();
          break;
        case '1': case '2': case '3': case '4': case '5': case '6': case '7': {
          const idx = parseInt(e.key) - 1;
          if (config.onNavigate) config.onNavigate(idx);
          else if (typeof window !== 'undefined') window.location.href = PAGES[idx];
          break;
        }
        default:
          break;
      }
    }

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [config]);
}
