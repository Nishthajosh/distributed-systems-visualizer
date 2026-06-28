'use client';

import { useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import { Node } from '@/lib/types';

const NODE_COLORS: Record<string, string> = {
  HEALTHY: '#22c55e',
  SUSPECT: '#eab308',
  DEAD: '#ef4444',
};

// Utility: place a point on a torus at angle θ
function torusPoint(theta: number, majorR: number): [number, number, number] {
  return [majorR * Math.cos(theta), 0, majorR * Math.sin(theta)];
}

// Single physical node sphere
function NodeSphere({
  position, color, label, selected, onClick,
}: {
  position: [number, number, number];
  color: string;
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  useFrame((_, dt) => {
    if (meshRef.current) {
      const target = hovered || selected ? 1.25 : 1;
      meshRef.current.scale.setScalar(
        THREE.MathUtils.lerp(meshRef.current.scale.x, target, Math.min(1, dt * 8))
      );
    }
  });

  return (
    <group position={position}>
      {/* Outer glow */}
      <mesh>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.15} />
      </mesh>
      {/* Main sphere */}
      <mesh
        ref={meshRef}
        onClick={onClick}
        onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = ''; }}
      >
        <sphereGeometry args={[0.16, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 1.2 : hovered ? 0.8 : 0.5}
          roughness={0.2}
          metalness={0.6}
        />
      </mesh>
      {/* Label */}
      <Text
        position={[0, 0.32, 0]}
        fontSize={0.12}
        color={color}
        anchorX="center"
        anchorY="middle"
        depthOffset={-1}
      >
        {label}
      </Text>
    </group>
  );
}

// Virtual node dot
function VNodeDot({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.04, 8, 8]} />
      <meshBasicMaterial color="#3b82f6" transparent opacity={0.5} />
    </mesh>
  );
}

// Lookup packet that travels around the ring
function LookupPacket({
  startTheta, endTheta, majorR, active, onDone,
}: {
  startTheta: number; endTheta: number; majorR: number;
  active: boolean; onDone: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const progressRef = useRef(0);
  const doneRef = useRef(false);

  useEffect(() => {
    progressRef.current = 0;
    doneRef.current = false;
  }, [active, startTheta, endTheta]);

  useFrame((_, dt) => {
    if (!active || doneRef.current) return;
    progressRef.current = Math.min(1, progressRef.current + dt * 1.2);
    const theta = startTheta + (endTheta - startTheta) * progressRef.current;
    const [x, , z] = torusPoint(theta, majorR);
    meshRef.current.position.set(x, 0.08, z);
    if (progressRef.current >= 1 && !doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  });

  if (!active) return null;
  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.07, 8, 8]} />
      <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={2} />
    </mesh>
  );
}

// Rotating ring scene
function RingScene({
  nodes, vnodePositions, showVNodes, selectedNodeId,
  lookupTheta, lookupTargetTheta, lookupActive,
  onNodeClick, onLookupDone,
}: {
  nodes: Node[];
  vnodePositions: { nodeId: string; theta: number }[];
  showVNodes: boolean;
  selectedNodeId: string | null;
  lookupTheta: number | null;
  lookupTargetTheta: number | null;
  lookupActive: boolean;
  onNodeClick: (id: string) => void;
  onLookupDone: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const MAJOR_R = 2.4;

  useFrame((_, dt) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.12;
    }
  });

  // Position each node evenly on the ring
  const nodeAngles = useMemo(() => {
    const step = (2 * Math.PI) / Math.max(1, nodes.length);
    return nodes.reduce<Record<string, number>>((acc, n, i) => {
      acc[n.id] = i * step;
      return acc;
    }, {});
  }, [nodes]);

  return (
    <group ref={groupRef}>
      {/* Torus ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[MAJOR_R, 0.04, 16, 128]} />
        <meshStandardMaterial color="#3b82f6" emissive="#1d4ed8" emissiveIntensity={0.4} metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Virtual node dots */}
      {showVNodes && vnodePositions.map((vn, i) => (
        <VNodeDot key={i} position={torusPoint(vn.theta, MAJOR_R)} />
      ))}

      {/* Physical nodes */}
      {nodes.map((node) => {
        const theta = nodeAngles[node.id] ?? 0;
        const color = NODE_COLORS[node.status] || '#94a3b8';
        return (
          <NodeSphere
            key={node.id}
            position={torusPoint(theta, MAJOR_R)}
            color={color}
            label={node.name}
            selected={selectedNodeId === node.id}
            onClick={() => onNodeClick(node.id)}
          />
        );
      })}

      {/* Lookup packet */}
      {lookupActive && lookupTheta !== null && lookupTargetTheta !== null && (
        <LookupPacket
          startTheta={lookupTheta}
          endTheta={lookupTargetTheta}
          majorR={MAJOR_R}
          active={lookupActive}
          onDone={onLookupDone}
        />
      )}
    </group>
  );
}

interface RingVisualizationProps {
  nodes: Node[];
  vnodePositions?: { nodeId: string; theta: number }[];
  showVNodes?: boolean;
  lookupKey?: string | null;
  lookupResult?: { nodeId: string; theta: number } | null;
  onNodeClick?: (nodeId: string) => void;
}

export function RingVisualization({
  nodes,
  vnodePositions = [],
  showVNodes = false,
  lookupResult = null,
  onNodeClick,
}: RingVisualizationProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [lookupActive, setLookupActive] = useState(false);
  const [lookupStartTheta, setLookupStartTheta] = useState<number | null>(null);
  const [lookupEndTheta, setLookupEndTheta] = useState<number | null>(null);

  // Trigger lookup animation when a result arrives
  useEffect(() => {
    if (lookupResult) {
      setLookupStartTheta(0);
      setLookupEndTheta(lookupResult.theta);
      setLookupActive(true);
      setSelectedNodeId(lookupResult.nodeId);
    }
  }, [lookupResult]);

  const handleNodeClick = (id: string) => {
    setSelectedNodeId(id);
    onNodeClick?.(id);
  };

  return (
    <Canvas
      camera={{ position: [0, 3.5, 5], fov: 50 }}
      style={{ background: 'transparent' }}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1.5} color="#60a5fa" />
      <pointLight position={[-5, -5, -5]} intensity={0.8} color="#a78bfa" />

      <RingScene
        nodes={nodes}
        vnodePositions={vnodePositions}
        showVNodes={showVNodes}
        selectedNodeId={selectedNodeId}
        lookupTheta={lookupStartTheta}
        lookupTargetTheta={lookupEndTheta}
        lookupActive={lookupActive}
        onNodeClick={handleNodeClick}
        onLookupDone={() => setLookupActive(false)}
      />

      <OrbitControls
        enablePan={false}
        minDistance={3}
        maxDistance={12}
        autoRotate={false}
      />
    </Canvas>
  );
}
