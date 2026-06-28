'use client';

import { useState } from 'react';
import { TopNav } from '@/components/layout/TopNav';
import { QuorumAnimation } from '@/components/quorum/QuorumAnimation';
import { ReadRepairFlow } from '@/components/repair/ReadRepairFlow';
import { GossipSpread } from '@/components/gossip/GossipSpread';
import { HintedHandoffViz } from '@/components/handoff/HintedHandoffViz';
import { WALViz } from '@/components/storage/WALViz';
import { MerkleTreeViz, buildDemoMerkleTree } from '@/components/merkle/MerkleTreeViz';
import { VectorClockViz } from '@/components/vectorclock/VectorClockViz';
import { motion } from 'framer-motion';

const DEMO_NODES = [
  { id: 'N1' }, { id: 'N2' }, { id: 'N3' },
  { id: 'N4' }, { id: 'N5' },
];

const DEMO_NODE_IDS = ['N1', 'N2', 'N3', 'N4', 'N5'];

const DEMO_CLOCKS: Record<string, Record<string, number>> = {
  N1: { N1: 5, N2: 3, N3: 2, N4: 1, N5: 0 },
  N2: { N1: 4, N2: 6, N3: 2, N4: 1, N5: 0 },
  N3: { N1: 4, N2: 3, N3: 4, N4: 1, N5: 0 },
  N4: { N1: 3, N2: 2, N3: 1, N4: 3, N5: 0 },
  N5: { N1: 2, N2: 1, N3: 1, N4: 0, N5: 2 },
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function VisualizationsPage() {
  const [quorumAcks, setQuorumAcks] = useState(0);
  const [quorumFailed, setQuorumFailed] = useState(false);
  const [gossipEvents, setGossipEvents] = useState<Array<{ from: string; to: string; id: string }>>([]);
  const [merkleStale, setMerkleStale] = useState<string[]>(['L2', 'B1']);
  const [antiEntropy, setAntiEntropy] = useState(false);
  const [handoffCount, setHandoffCount] = useState(4);
  const [handoffStatus, setHandoffStatus] = useState<'DEAD' | 'HEALTHY'>('DEAD');
  const [delivering, setDelivering] = useState(false);

  const triggerQuorum = () => {
    setQuorumAcks(0);
    setQuorumFailed(false);
    let acks = 0;
    const interval = setInterval(() => {
      acks++;
      setQuorumAcks(acks);
      if (acks >= 2) clearInterval(interval);
    }, 600);
  };

  const triggerQuorumFail = () => {
    setQuorumAcks(1);
    setTimeout(() => setQuorumFailed(true), 400);
  };

  const triggerGossip = () => {
    const from = DEMO_NODE_IDS[Math.floor(Math.random() * DEMO_NODE_IDS.length)];
    const to = DEMO_NODE_IDS[Math.floor(Math.random() * DEMO_NODE_IDS.length)];
    const id = `gossip-${Date.now()}`;
    setGossipEvents(prev => [...prev, { from, to, id }]);
    setTimeout(() => setGossipEvents(prev => prev.filter(e => e.id !== id)), 2000);
  };

  const triggerAntiEntropy = () => {
    setAntiEntropy(true);
    // Simulate repair of stale nodes
    setTimeout(() => setMerkleStale(['L2']), 1000);
    setTimeout(() => setMerkleStale([]), 2200);
    setTimeout(() => setAntiEntropy(false), 2500);
  };

  const triggerRecovery = () => {
    setHandoffStatus('HEALTHY');
    setDelivering(true);
    setTimeout(() => {
      setHandoffCount(0);
      setTimeout(() => {
        setDelivering(false);
      }, 1500);
    }, 800);
  };

  return (
    <div className="flex flex-col flex-1">
      <TopNav title="Algorithm Visualizations" />
      <div className="flex-1 p-6 overflow-auto">
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6"
          variants={container}
          initial="hidden"
          animate="show"
        >
          {/* Quorum */}
          <motion.div variants={item} className="flex flex-col gap-3">
            <QuorumAnimation
              operation="write"
              required={2}
              acks={quorumAcks}
              failed={quorumFailed}
              nodeIds={['N1', 'N2', 'N3']}
            />
            <div className="flex gap-2">
              <button
                onClick={triggerQuorum}
                className="flex-1 py-2 text-xs rounded-lg bg-green-600/20 border border-green-600/40 text-green-400 hover:bg-green-600/30 transition"
              >
                ✓ Simulate Success
              </button>
              <button
                onClick={triggerQuorumFail}
                className="flex-1 py-2 text-xs rounded-lg bg-red-600/20 border border-red-600/40 text-red-400 hover:bg-red-600/30 transition"
              >
                ✗ Simulate Failure
              </button>
            </div>
          </motion.div>

          {/* Read Repair */}
          <motion.div variants={item}>
            <ReadRepairFlow nodeIds={['N1', 'N2', 'N3']} staleNode="N2" />
          </motion.div>

          {/* WAL */}
          <motion.div variants={item}>
            <WALViz nodeId="N1" />
          </motion.div>

          {/* Gossip */}
          <motion.div variants={item} className="flex flex-col gap-3">
            <GossipSpread nodes={DEMO_NODES} activeEvents={gossipEvents} />
            <button
              onClick={triggerGossip}
              className="py-2 text-xs rounded-lg bg-purple-600/20 border border-purple-600/40 text-purple-400 hover:bg-purple-600/30 transition"
            >
              ⟳ Trigger Gossip Round
            </button>
          </motion.div>

          {/* Hinted Handoff */}
          <motion.div variants={item} className="flex flex-col gap-3">
            <HintedHandoffViz
              coordinator="N1"
              targetNode="N3"
              hintsCount={handoffCount}
              targetStatus={handoffStatus}
              delivering={delivering}
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setHandoffStatus('DEAD'); setHandoffCount(4); setDelivering(false); }}
                className="flex-1 py-2 text-xs rounded-lg bg-red-600/20 border border-red-600/40 text-red-400 hover:bg-red-600/30 transition"
              >
                ☠ Mark Dead
              </button>
              <button
                onClick={triggerRecovery}
                disabled={handoffStatus === 'HEALTHY' && handoffCount === 0}
                className="flex-1 py-2 text-xs rounded-lg bg-green-600/20 border border-green-600/40 text-green-400 hover:bg-green-600/30 disabled:opacity-40 transition"
              >
                ↑ Recover & Deliver
              </button>
            </div>
          </motion.div>

          {/* Merkle Tree */}
          <motion.div variants={item} className="flex flex-col gap-3">
            <MerkleTreeViz
              nodes={buildDemoMerkleTree(merkleStale).map(n => ({
                ...n,
                syncing: antiEntropy && merkleStale.includes(n.id),
                synced: antiEntropy && !merkleStale.includes(n.id) && n.level > 0,
              }))}
              antiEntropyActive={antiEntropy}
            />
            <button
              onClick={triggerAntiEntropy}
              disabled={antiEntropy}
              className="py-2 text-xs rounded-lg bg-orange-600/20 border border-orange-600/40 text-orange-400 hover:bg-orange-600/30 disabled:opacity-40 transition"
            >
              {antiEntropy ? '⟳ Syncing...' : '⟳ Run Anti-Entropy Sync'}
            </button>
          </motion.div>

          {/* Vector Clock */}
          <motion.div variants={item} className="xl:col-span-2">
            <VectorClockViz
              nodeIds={DEMO_NODE_IDS.slice(0, 4)}
              clocks={DEMO_CLOCKS}
              conflicts={[
                {
                  id: 'c1',
                  versionA: {
                    nodeId: 'N1',
                    clock: { N1: 5, N2: 3 },
                    value: '"price": 99.99',
                  },
                  versionB: {
                    nodeId: 'N2',
                    clock: { N1: 4, N2: 6 },
                    value: '"price": 89.99',
                  },
                },
              ]}
            />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
