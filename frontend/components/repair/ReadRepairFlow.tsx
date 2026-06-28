'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, ArrowRight, Search, RefreshCw, Database } from 'lucide-react';

type Step = 'idle' | 'read' | 'compare' | 'repair' | 'sync';

const STEP_INFO: Record<Exclude<Step, 'idle'>, { label: string; icon: React.ReactNode; color: string; desc: string }> = {
  read: {
    label: 'Step 1: READ',
    icon: <Search className="w-4 h-4" />,
    color: 'text-blue-400',
    desc: 'Scanning all replicas for current value...',
  },
  compare: {
    label: 'Step 2: COMPARE',
    icon: <ArrowRight className="w-4 h-4" />,
    color: 'text-orange-400',
    desc: 'Comparing versions across replicas — stale replica detected!',
  },
  repair: {
    label: 'Step 3: REPAIR',
    icon: <RefreshCw className="w-4 h-4" />,
    color: 'text-orange-400',
    desc: 'Writing latest value to stale replica in background...',
  },
  sync: {
    label: 'Step 4: SYNC',
    icon: <CheckCircle className="w-4 h-4" />,
    color: 'text-green-400',
    desc: 'All replicas are now consistent.',
  },
};

interface Props {
  autoPlay?: boolean;
  nodeIds?: [string, string, string];
  staleNode?: string;
  className?: string;
}

export function ReadRepairFlow({ autoPlay = false, nodeIds = ['N1', 'N2', 'N3'], staleNode = 'N3', className = '' }: Props) {
  const [step, setStep] = useState<Step>('idle');

  const advance = () => {
    setStep(prev => {
      if (prev === 'idle') return 'read';
      if (prev === 'read') return 'compare';
      if (prev === 'compare') return 'repair';
      if (prev === 'repair') return 'sync';
      return 'idle';
    });
  };

  useEffect(() => {
    if (!autoPlay) return;
    const interval = setInterval(advance, 1200);
    return () => clearInterval(interval);
  }, [autoPlay]);

  const stepOrder: Exclude<Step, 'idle'>[] = ['read', 'compare', 'repair', 'sync'];
  const currentIdx = stepOrder.indexOf(step as Exclude<Step, 'idle'>);

  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl p-5 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-orange-400" />
          Read Repair
        </h3>
        <button
          onClick={advance}
          className="text-xs px-2.5 py-1 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 border border-orange-500/30 transition"
        >
          {step === 'sync' ? 'Reset' : step === 'idle' ? '▶ Start' : 'Next →'}
        </button>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-1 mb-5">
        {stepOrder.map((s, i) => (
          <div key={s} className="flex items-center gap-1 flex-1">
            <motion.div
              animate={{
                backgroundColor: i <= currentIdx && step !== 'idle'
                  ? (i === currentIdx ? '#f97316' : '#22c55e')
                  : '#3f3f46',
              }}
              className="w-6 h-6 rounded-full text-white text-xs flex items-center justify-center font-bold flex-shrink-0"
            >
              {i <= currentIdx && step !== 'idle' && i < currentIdx ? '✓' : i + 1}
            </motion.div>
            {i < stepOrder.length - 1 && (
              <motion.div
                animate={{ backgroundColor: i < currentIdx && step !== 'idle' ? '#22c55e' : '#3f3f46' }}
                className="flex-1 h-0.5 rounded"
              />
            )}
          </div>
        ))}
      </div>

      {/* Node replicas */}
      <div className="flex gap-3 mb-5">
        {nodeIds.map((nid, i) => {
          const isStale = nid === staleNode;
          const beingRepaired = isStale && (step === 'repair' || step === 'sync');
          const isBeingRead = step === 'read';
          return (
            <motion.div
              key={nid}
              animate={{
                borderColor: beingRepaired
                  ? '#22c55e'
                  : isBeingRead
                    ? '#3b82f6'
                    : isStale && step === 'compare'
                      ? '#ef4444'
                      : '#3f3f46',
                scale: isBeingRead ? 1.04 : 1,
              }}
              className="flex-1 border rounded-xl p-3 flex flex-col items-center gap-2"
            >
              <Database className={`w-5 h-5 ${isStale && step === 'compare' ? 'text-red-400' : beingRepaired ? 'text-green-400' : 'text-blue-400'}`} />
              <span className="text-xs font-bold text-zinc-200">{nid}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full font-mono ${
                isStale && step === 'compare'
                  ? 'bg-red-500/10 text-red-400'
                  : beingRepaired
                    ? 'bg-green-500/10 text-green-400'
                    : 'bg-blue-500/10 text-blue-400'
              }`}>
                {isStale && step === 'compare' ? 'v1' : (step !== 'idle' ? 'v2' : '—')}
              </span>
              {isStale && step === 'compare' && (
                <span className="text-xs text-red-400 font-medium">STALE</span>
              )}
              {beingRepaired && step === 'sync' && (
                <CheckCircle className="w-3 h-3 text-green-400" />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Step description */}
      <AnimatePresence mode="wait">
        {step !== 'idle' && (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700`}
          >
            <span className={STEP_INFO[step as Exclude<Step, 'idle'>].color}>
              {STEP_INFO[step as Exclude<Step, 'idle'>].icon}
            </span>
            <div>
              <div className={`text-xs font-semibold ${STEP_INFO[step as Exclude<Step, 'idle'>].color}`}>
                {STEP_INFO[step as Exclude<Step, 'idle'>].label}
              </div>
              <div className="text-xs text-zinc-400">{STEP_INFO[step as Exclude<Step, 'idle'>].desc}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {step === 'sync' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-3 text-center py-2 bg-green-500/10 rounded-lg border border-green-500/20"
        >
          <span className="text-green-400 text-sm font-semibold">✓ Replica Synchronized</span>
        </motion.div>
      )}
    </div>
  );
}
