import React, { useRef, useState } from "react";
import { Canvas, ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

type Props = {
  stats: number[];
  onError?: (error: Error) => void;
};

const GLOW_COLORS = ["#8B5CF6", "#22D3EE", "#EC4899"]; // violet, cyan, pink

const StatOrb = ({ value: _value, label: _label, color, index }: { value: number; label: string; color: string; index: number }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  const [hovered, setHovered] = useState(false);

  // Float animation via useFrame on the parent group is handled by scene; here we just hover-scale
  const onPointerOver = (_event: ThreeEvent<PointerEvent>) => setHovered(true);
  const onPointerOut = (_event: ThreeEvent<PointerEvent>) => setHovered(false);

  return (
    <group position={[0, 0, index * 1.6]}>
      <mesh ref={meshRef} castShadow receiveShadow onPointerOver={onPointerOver} onPointerOut={onPointerOut} scale={hovered ? 1.15 : 1}>
        <sphereGeometry args={[0.75, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered ? 2.5 : 1.2}
          metalness={0.6}
          roughness={0.15}
        />
      </mesh>
      {/* inner bright core */}
      <mesh scale={hovered ? 0.5 : 0.4}>
        <sphereGeometry args={[0.3, 24, 24]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={3} />
      </mesh>
      {/* halo ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.95, 0.02, 16, 64]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} transparent opacity={0.6} />
      </mesh>
    </group>
  );
};

export const OrbsScene: React.FC<Props> = ({ stats, onError }) => {
  try {
    return (
      <Canvas
        shadows
        camera={{ position: [0, 0, 6], fov: 45 }}
        style={{ width: "100%", height: "100%", background: "transparent", display: "block" }}
      >
        <ambientLight intensity={0.35} />
        <pointLight position={[5, 5, 5]} intensity={1.2} color="#8B5CF6" />
        <pointLight position={[-5, -5, 5]} intensity={1.2} color="#22D3EE" />
        <spotLight position={[0, 8, 6]} intensity={2.5} color="#EC4899" angle={0.5} penumbra={0.7} decay={1.5} />

        {stats.slice(0, 3).map((value, i) => (
          <StatOrb key={i} value={value} label={`Stat ${i + 1}`} color={GLOW_COLORS[i % GLOW_COLORS.length]} index={i} />
        ))}
      </Canvas>
    );
  } catch (e) {
    onError?.(e as Error);
    return null;
  }
};

export default OrbsScene;
