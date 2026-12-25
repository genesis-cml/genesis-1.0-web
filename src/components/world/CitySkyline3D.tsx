import React, { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { registerR3FAdvance, scrollWorldState } from '../../state/scrollStore';

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const CITY_COLORS = ['#38BDF8', '#F43F5E', '#A855F7', '#22D3EE', '#34D399'];

const SkylineScene: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  const { camera, advance } = useThree();
  const trainRef = useRef<THREE.Mesh>(null);
  const pulseLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    registerR3FAdvance(advance);
    return () => registerR3FAdvance(null);
  }, [advance]);

  // 5 Japanese City Districts along Z (0 to -120)
  const buildings = useMemo(() => {
    const items: {
      pos: [number, number, number];
      scale: [number, number, number];
      accent: string;
      stripSide: number;
    }[] = [];
    const count = isMobile ? 40 : 75;
    for (let i = 0; i < count; i++) {
      const district = Math.min(4, Math.floor((i / count) * 5));
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (6.5 + ((i * 5.3) % 14));
      const z = 8 - i * (135 / count);
      const h = 6 + ((i * 17) % 24);
      const w = 2.4 + ((i * 3.1) % 3.2);
      const d = 2.4 + ((i * 2.7) % 3.2);
      items.push({
        pos: [x, h / 2 - 4, z],
        scale: [w, h, d],
        accent: CITY_COLORS[district],
        stripSide: -side * (w * 0.51),
      });
    }
    return items;
  }, [isMobile]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollWorldState.smoothProgress +=
      (scrollWorldState.progress - scrollWorldState.smoothProgress) * Math.min(1, dt * 6.5);

    const s = scrollWorldState.smoothProgress;
    const px = scrollWorldState.pointerX;
    const py = scrollWorldState.pointerY;

    const camZ = 16 - s * 116;
    const camX = Math.sin(s * Math.PI * 2) * 1.6 + px * (isMobile ? 0.5 : 1.3);
    const camY = 2.4 + Math.cos(s * Math.PI * 1.5) * 0.6 - py * 0.5;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(px * 0.9, 2.0 - py * 0.4, camZ - 28);

    // Passing Shinkansen light streak along elevated rail
    if (trainRef.current) {
      const loopZ = 20 - ((state.clock.elapsedTime * 36) % 160);
      trainRef.current.position.set(3.4, -1.6, loopZ);
    }

    if (pulseLightRef.current) {
      const cityIdx = Math.min(4, Math.floor(s * 5));
      pulseLightRef.current.color.set(CITY_COLORS[cityIdx]);
      pulseLightRef.current.position.set(camX, 4.5, camZ - 14);
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#05070E', 0.022]} />
      <ambientLight color="#1e293b" intensity={0.45} />
      <pointLight ref={pulseLightRef} color="#38BDF8" intensity={32} distance={55} decay={1.6} />

      {/* Wet Midnight Rail & Street Deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4, -55]}>
        <planeGeometry args={[90, 180]} />
        <meshStandardMaterial color="#04060c" roughness={0.22} metalness={0.65} />
      </mesh>

      {/* Dual Shinkansen Rail Tracks */}
      {[-0.8, 0.8].map((rx) => (
        <mesh key={rx} position={[rx, -3.92, -55]}>
          <boxGeometry args={[0.08, 0.08, 170]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Passing Shinkansen Light-Train */}
      <mesh ref={trainRef}>
        <boxGeometry args={[0.55, 0.45, 11]} />
        <meshBasicMaterial color="#22D3EE" transparent opacity={0.85} />
      </mesh>

      {/* 5-District Japanese City Skyline */}
      {buildings.map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh scale={b.scale}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#080c18" roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[b.stripSide, 0, 0]}>
            <boxGeometry args={[0.06, b.scale[1] * 0.78, 0.14]} />
            <meshBasicMaterial color={b.accent} transparent opacity={0.72} />
          </mesh>
        </group>
      ))}

      <Sparkles
        count={isMobile ? 70 : 180}
        scale={[26, 18, 140]}
        position={[0, 3, -55]}
        size={2.2}
        speed={0.4}
        opacity={0.6}
        color="#38BDF8"
      />
    </>
  );
};

export const CitySkyline3D: React.FC = () => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <WebGLErrorBoundary
      fallback={
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 bg-gradient-to-b from-[#05070E] via-[#091024] to-[#05070E]"
        />
      }
    >
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <Canvas
          frameloop="never"
          dpr={isMobile ? [1, 1.25] : [1, 1.5]}
          camera={{ fov: isMobile ? 56 : 44, near: 0.2, far: 180, position: [0, 2.4, 16] }}
          gl={{ antialias: !isMobile, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#05070E']} />
          <SkylineScene isMobile={isMobile} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};
