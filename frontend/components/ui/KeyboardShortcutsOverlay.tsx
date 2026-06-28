'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const shortcuts = [
  { key: 'K', desc: 'Kill random node' },
  { key: 'R', desc: 'Restart last killed node' },
  { key: 'G', desc: 'Generate 100 requests' },
  { key: 'T', desc: 'Trigger anti-entropy sync' },
  { key: 'Space', desc: 'Pause / resume simulation' },
  { key: '1–7', desc: 'Switch between pages' },
  { key: '?', desc: 'Show / hide this overlay' },
];

export function KeyboardShortcutsOverlay({ visible, onClose }: Props) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            onClick={e => e.stopPropagation()}
            className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 w-80 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-blue-400" />
                <span className="font-semibold text-zinc-100">Keyboard Shortcuts</span>
              </div>
              <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {shortcuts.map(({ key, desc }) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <kbd className="px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs">{key}</kbd>
                  <span className="text-zinc-400 text-xs">{desc}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-zinc-600 mt-4 text-center">Press <kbd className="px-1 bg-zinc-800 rounded text-zinc-400">?</kbd> to dismiss</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
