import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Html } from "@react-three/drei";
import * as THREE from "three";

type Props = {
  stats: number[];
  labels: string[];
  onError?: (error: Error) => void;
};

const GLOW_COLORS = ["#22D3EE", "#EC4899", "#8B5CF6"];

const GlowingSphere = ({ color, index }: { color: string; index: number }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  const timeRef = useRef(0);

  useFrame((state) => {
    const { time } = state as unknown as { time: number };
    timeRef.current = time;
    if (meshRef.current) {
      meshRef.current.position.y = Math.sin(time * 0.8 + index) * 0.12;
      meshRef.current.rotation.z = Math.sin(time * 0.5 + index) * 0.05;
    }
  });

  return (
    <mesh ref={meshRef} castShadow receiveShadow>
      <sphereGeometry args={[0.7, 48, 48]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={2}
        metalness={0}
        roughness={0.1}
      />
    </mesh>
  );
};

const RotatingRing = ({ color, index }: { color: string; index: number }) => {
  const groupRef = useRef<THREE.Group>(null!);

  useFrame((state) => {
    const { time } = state as unknown as { time: number };
    if (groupRef.current) {
      groupRef.current.rotation.x = 0.6 + Math.sin(time * 0.3 + index) * 0.15;
      groupRef.current.rotation.y = time * 0.4 + index * 0.7;
      groupRef.current.rotation.z = 0.3 + Math.cos(time * 0.2 + index) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <torusGeometry args={[1.05, 0.018, 24, 64]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.2}
          transparent
          opacity={0.55}
        />
      </mesh>
      <mesh>
        <ringGeometry args={[1.12, 1.18, 64]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

const ParticleField = () => {
  const pointsRef = useRef<THREE.Points>(null!);
  const positions: number[] = [];
  const colors: number[] = [];

  for (let i = 0; i < 1200; i++) {
    positions.push((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    const c = new THREE.Color(GLOW_COLORS[i % 3]);
    colors.push(c.r, c.g, c.b);
  }

  useFrame((state) => {
    const { time } = state as unknown as { time: number };
    if (pointsRef.current) {
      pointsRef.current.rotation.y = time * 0.05;
      pointsRef.current.rotation.x = time * 0.03;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={new Float32Array(positions)} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={new Float32Array(colors)} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial transparent size={0.035} vertexColors />
    </points>
  );
};

export const OrbsScene: React.FC<Props> = ({ stats, labels, onError }) => {
  try {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
        <Canvas
          shadows
          camera={{ position: [0, 2, 8], fov: 50 }}
          style={{ width: "100%", height: "100%", background: "transparent", display: "block" }}
        >
          <ambientLight intensity={0.6} />
          <pointLight position={[5, 4, 6]} intensity={2} color="#22D3EE" />
          <pointLight position={[-5, 4, 6]} intensity={2} color="#EC4899" />
          <pointLight position={[0, -4, 6]} intensity={2} color="#8B5CF6" />

          <ParticleField />
          <Stars radius={60} depth={80} count={300} factor={3} saturation={0} speed={1} />

          {stats.slice(0, 3).map((_, i) => {
            const x = i === 0 ? -2.8 : i === 1 ? 0 : 2.8;
            return (
              <group key={i} position={[x, 0, 0]}>
                <GlowingSphere color={GLOW_COLORS[i]} index={i} />
                <RotatingRing color={GLOW_COLORS[i]} index={i} />
                <Html
                  position={[0, -1.1, 0]}
                  center
                  style={{
                    color: "white",
                    fontWeight: "bold",
                    fontSize: 18,
                    textShadow: "0 0 8px rgba(0,0,0,0.8)",
                    pointerEvents: "none",
                  }}
                >
                  {labels?.[i] ?? `Orb ${i + 1}`}<br />
                  {stats?.[i] ?? "—"}
                </Html>
              </group>
            );
          })}
        </Canvas>
      </div>
    );
  } catch (e) {
    onError?.(e as Error);
    return null;
  }
};

export default OrbsScene;
