'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard,
  Server,
  Circle,
  Play,
  BarChart3,
  ScrollText,
  Settings,
  Zap,
  Activity,
  Sparkles,
  Sun,
  Moon,
  Keyboard,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';
import { KeyboardShortcutsOverlay } from '@/components/ui/KeyboardShortcutsOverlay';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/cluster', label: 'Cluster', icon: Server },
  { href: '/ring', label: 'Hash Ring', icon: Circle },
  { href: '/simulation', label: 'Simulation', icon: Play },
  { href: '/metrics', label: 'Metrics', icon: BarChart3 },
  { href: '/logs', label: 'Event Logs', icon: ScrollText },
  { href: '/visualizations', label: 'Visualizations', icon: Sparkles },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [showShortcuts, setShowShortcuts] = useState(false);

  return (
    <>
      <aside className="flex flex-col w-60 min-h-screen bg-zinc-950 dark:bg-zinc-950 border-r border-zinc-800 transition-colors">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-zinc-800">
          <div className="p-1.5 rounded-lg bg-blue-600">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-white tracking-wide">DynamoLab</div>
            <div className="text-xs text-zinc-400">ANTIGRAVITY</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all',
                pathname === href || pathname.startsWith(href + '/')
                  ? 'bg-blue-600/20 text-blue-400 font-medium'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 space-y-2">
          {/* Theme + shortcuts row */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-all flex-1"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-yellow-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-blue-400" />
              )}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
            <button
              onClick={() => setShowShortcuts(true)}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-all"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Activity className="w-3 h-3" />
            <span>Amazon Dynamo Simulator</span>
          </div>
        </div>
      </aside>

      <KeyboardShortcutsOverlay visible={showShortcuts} onClose={() => setShowShortcuts(false)} />
    </>
  );
}
