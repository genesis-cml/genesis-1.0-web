import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { scrollWorldState } from '../../state/scrollStore';

interface SpatialCoreProps {
  theme: 'dark' | 'light';
  isMobile: boolean;
}

export const SpatialCore: React.FC<SpatialCoreProps> = ({ theme, isMobile }) => {
  const isDark = theme === 'dark';
  const groupRef = useRef<THREE.Group>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const crystalRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const s = scrollWorldState.smoothProgress;
    const px = scrollWorldState.pointerX;
    const py = scrollWorldState.pointerY;
    const vel = Math.min(Math.abs(scrollWorldState.velocity) * 0.015, 0.45);

    if (groupRef.current) {
      const lateral = isMobile ? 0 : Math.cos(s * Math.PI * 2) * 4.8;
      groupRef.current.position.set(
        state.camera.position.x * 0.55 + lateral,
        1.55 + Math.sin(s * Math.PI * 3) * 0.85,
        state.camera.position.z - 15.5
      );
      const scale = 1 + scrollWorldState.clickPulse * 0.28 + vel * 0.35;
      groupRef.current.scale.setScalar(scale);
    }

    if (wireRef.current) {
      wireRef.current.rotation.y = t * 0.28 + s * Math.PI * 3.5 + px * 0.9;
      wireRef.current.rotation.x = t * 0.16 + py * 0.7;
    }
    if (crystalRef.current) {
      crystalRef.current.rotation.y = -t * 0.52 - s * Math.PI * 4.5;
      crystalRef.current.rotation.z = t * 0.34;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = t * 0.38 + s * 3.2;
      ring1Ref.current.rotation.y = px * 1.1;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.44 - py * 1.1;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z = t * 0.32 + s * 2.4;
      ring3Ref.current.rotation.x = -t * 0.22;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={1.5} rotationIntensity={0.12} floatIntensity={0.25}>
        <mesh ref={wireRef}>
          <icosahedronGeometry args={[2.25, 1]} />
          <meshBasicMaterial
            color={isDark ? '#8b5cf6' : '#6d28d9'}
            wireframe
            transparent
            opacity={isDark ? 0.5 : 0.36}
          />
        </mesh>

        <mesh ref={crystalRef}>
          <octahedronGeometry args={[1.18, 0]} />
          <meshStandardMaterial
            color={isDark ? '#312e81' : '#4f46e5'}
            emissive={isDark ? '#7c3aed' : '#6d28d9'}
            emissiveIntensity={isDark ? 0.75 : 0.42}
            roughness={0.18}
            metalness={0.9}
            transparent
            opacity={0.86}
          />
        </mesh>

        <mesh ref={ring1Ref}>
          <torusGeometry args={[3.35, 0.036, 12, isMobile ? 48 : 88]} />
          <meshBasicMaterial color={isDark ? '#d946ef' : '#a21caf'} transparent opacity={0.62} />
        </mesh>

        <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[4.05, 0.026, 12, isMobile ? 48 : 88]} />
          <meshBasicMaterial color={isDark ? '#3b82f6' : '#2563eb'} transparent opacity={0.5} />
        </mesh>

        <mesh ref={ring3Ref} rotation={[Math.PI / 2.2, Math.PI / 4, 0]}>
          <torusGeometry args={[4.75, 0.02, 10, isMobile ? 40 : 72]} />
          <meshBasicMaterial color={isDark ? '#6366f1' : '#4338ca'} transparent opacity={0.36} />
        </mesh>
      </Float>
    </group>
  );
};
