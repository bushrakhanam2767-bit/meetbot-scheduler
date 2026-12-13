import React, { useRef, useState, useEffect } from "react";
import { Canvas, useFrame, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";

const GlassCalendar = ({ rotationSpeed }: { rotationSpeed: number }) => {
  const groupRef = useRef<THREE.Group>(null!);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    const { time } = state as unknown as { time: number };
    if (groupRef.current) {
      groupRef.current.rotation.y += rotationSpeed * 0.001;
      groupRef.current.rotation.x = Math.sin(time * 0.001) * 0.2;
    }
  });

  const onPointerOver = (_event: ThreeEvent<PointerEvent>) => setHovered(true);
  const onPointerOut = (_event: ThreeEvent<PointerEvent>) => setHovered(false);

  return (
    <group ref={groupRef}>
      {/* Calendar base block */}
      <mesh castShadow receiveShadow onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
        <boxGeometry args={[1.2, 1.6, 0.1]} />
        <meshStandardMaterial
          color="#0f0f1a"
          metalness={0.9}
          roughness={0.1}
          transparent
          opacity={0.85}
          envMapIntensity={2}
        />
      </mesh>
      {/* Glass front panel */}
      <mesh>
        <planeGeometry args={[1.1, 1.5]} />
        <meshStandardMaterial
          color="#b388ff"
          transparent
          opacity={hovered ? 0.4 : 0.25}
          metalness={0.8}
          roughness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Calendar grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((_, i) => (
        <mesh key={i}>
          <planeGeometry args={[1.05, 0.01]} />
          <meshStandardMaterial color="#4dd0e1" transparent opacity={0.6} />
        </mesh>
      ))}
      {[0, 0.3, 0.6, 0.9].map((_, i) => (
        <mesh key={`v${i}`} rotation={new THREE.Euler(0, 0, Math.PI / 2)}>
          <planeGeometry args={[1.45, 0.01]} />
          <meshStandardMaterial color="#ff4081" transparent opacity={0.6} />
        </mesh>
      ))}
      {/* Floating date block */}
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.4, 0.3, 0.02]} />
        <meshStandardMaterial color="#ffffff" emissive="#b388ff" emissiveIntensity={2} />
      </mesh>
    </group>
  );
};

const OrbitingClock = ({ radius, angle, speed }: { radius: number; angle: number; speed: number }) => {
  const clockRef = useRef<THREE.Group>(null!);
  const timeRef = useRef(0);

  useFrame((state) => {
    const { delta } = state as unknown as { delta: number };
    timeRef.current += delta * speed;
    const x = Math.cos(timeRef.current + angle) * radius;
    const z = Math.sin(timeRef.current + angle) * radius;
    const y = Math.sin(timeRef.current * 0.7) * 0.3;
    clockRef.current.position.set(x, y, z);
    clockRef.current.lookAt(0, 0, 0);
    clockRef.current.rotation.z += delta * 0.5;
  });

  return (
    <group ref={clockRef}>
      <mesh>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color="#4dd0e1" emissive="#4dd0e1" emissiveIntensity={2} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.14, 0.015, 8, 24]} />
        <meshStandardMaterial color="#b388ff" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
};

export const Calendar3D: React.FC = () => {
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      mouseRef.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <Canvas shadows camera={{ position: [0, 0, 5], fov: 45 }}>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1.5} color="#b388ff" />
      <pointLight position={[-5, -5, 5]} intensity={1.5} color="#4dd0e1" />
      <spotLight position={[0, 8, 5]} intensity={2} color="#ff4081" angle={0.6} penumbra={0.5} />

      <OrbitControls enableZoom enablePan={false} autoRotate={false} />

      <GlassCalendar rotationSpeed={0.5} />
      <OrbitingClock radius={2.2} angle={0} speed={0.5} />
      <OrbitingClock radius={2.6} angle={2} speed={0.3} />
      <OrbitingClock radius={3} angle={4} speed={0.4} />

      <Stars radius={50} depth={50} count={200} factor={4} saturation={0} />
      <fog attach="fog" args={[0x0a0a0f, 5, 30]} />
    </Canvas>
  );
};