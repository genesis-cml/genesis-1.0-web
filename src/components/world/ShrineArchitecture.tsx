import React, { useMemo } from 'react';
import { Float } from '@react-three/drei';

interface ShrineArchitectureProps {
  theme: 'dark' | 'light';
  isMobile: boolean;
}

export const ShrineArchitecture: React.FC<ShrineArchitectureProps> = ({ theme, isMobile }) => {
  const isDark = theme === 'dark';

  const toriiPositions = useMemo(() => [6, -12, -30, -48, -66, -84, -102], []);

  const skylineBlocks = useMemo(() => {
    const blocks: { pos: [number, number, number]; scale: [number, number, number]; glow: string }[] = [];
    const count = isMobile ? 12 : 24;
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 4 - i * 4.8;
      const x = side * (16 + ((i * 7) % 14));
      const h = 10 + ((i * 11) % 24);
      const w = 2.8 + ((i * 3) % 4);
      const d = 2.8 + ((i * 5) % 4);
      const glow = i % 3 === 0 ? '#d946ef' : i % 3 === 1 ? '#4f46e5' : '#2563eb';
      blocks.push({ pos: [x, h / 2 - 3.5, z], scale: [w, h, d], glow });
    }
    return blocks;
  }, [isMobile]);

  const lanternPositions = useMemo(
    () => [
      [-6.8, -1.2, -3],
      [6.8, -1.2, -3],
      [-6.8, -1.2, -21],
      [6.8, -1.2, -21],
      [-6.8, -1.2, -39],
      [6.8, -1.2, -39],
      [-6.8, -1.2, -57],
      [6.8, -1.2, -57],
      [-6.8, -1.2, -75],
      [6.8, -1.2, -75],
    ] as [number, number, number][],
    []
  );

  const lacquerColor = isDark ? '#0c0a24' : '#c6bef6';
  const beamTrim = isDark ? '#1e1b4b' : '#9c92e8';

  return (
    <group>
      {/* Multi-tier Futuristic Torii Sanctuary Corridor */}
      {toriiPositions.map((zPos, idx) => {
        const stripColor = idx % 3 === 0 ? '#d946ef' : idx % 3 === 1 ? '#6366f1' : '#3b82f6';
        return (
          <group
            key={zPos}
            position={[0, 0, zPos]}
            rotation={[0, 0, (idx % 2 === 0 ? 1 : -1) * 0.012]}
          >
            {/* Left & Right Pillars */}
            <mesh position={[-4.6, 2.0, 0]}>
              <boxGeometry args={[0.52, 11.4, 0.52]} />
              <meshStandardMaterial
                color={lacquerColor}
                roughness={0.32}
                metalness={0.72}
                transparent
                opacity={isDark ? 0.96 : 0.55}
              />
            </mesh>
            <mesh position={[4.6, 2.0, 0]}>
              <boxGeometry args={[0.52, 11.4, 0.52]} />
              <meshStandardMaterial
                color={lacquerColor}
                roughness={0.32}
                metalness={0.72}
                transparent
                opacity={isDark ? 0.96 : 0.55}
              />
            </mesh>

            {/* Pillar Bases */}
            <mesh position={[-4.6, -3.15, 0]}>
              <boxGeometry args={[0.92, 0.72, 0.92]} />
              <meshStandardMaterial color={beamTrim} roughness={0.4} metalness={0.8} />
            </mesh>
            <mesh position={[4.6, -3.15, 0]}>
              <boxGeometry args={[0.92, 0.72, 0.92]} />
              <meshStandardMaterial color={beamTrim} roughness={0.4} metalness={0.8} />
            </mesh>

            {/* Upper Kasagi Beam (wide curved silhouette effect via layered boxes) */}
            <mesh position={[0, 7.65, 0]}>
              <boxGeometry args={[12.8, 0.62, 0.82]} />
              <meshStandardMaterial color={lacquerColor} roughness={0.28} metalness={0.78} />
            </mesh>
            <mesh position={[0, 8.05, 0]}>
              <boxGeometry args={[13.6, 0.22, 0.94]} />
              <meshStandardMaterial color={beamTrim} roughness={0.3} metalness={0.82} />
            </mesh>

            {/* Lower Nuki Beam */}
            <mesh position={[0, 5.95, 0]}>
              <boxGeometry args={[10.4, 0.36, 0.48]} />
              <meshStandardMaterial color={lacquerColor} roughness={0.34} metalness={0.7} />
            </mesh>

            {/* Central Tablet (Gakuzuka) */}
            <mesh position={[0, 6.8, 0]}>
              <boxGeometry args={[0.68, 1.38, 0.38]} />
              <meshStandardMaterial color={beamTrim} roughness={0.25} metalness={0.85} />
            </mesh>

            {/* Controlled Neon Edge Strip */}
            <mesh position={[0, 5.73, 0.01]}>
              <boxGeometry args={[9.4, 0.075, 0.52]} />
              <meshBasicMaterial
                color={stripColor}
                transparent
                opacity={isDark ? 0.78 : 0.42}
              />
            </mesh>
          </group>
        );
      })}

      {/* Distant Neo-Tokyo Monolith Skyline */}
      {skylineBlocks.map((b, i) => (
        <group key={i} position={b.pos}>
          <mesh scale={b.scale}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
              color={isDark ? '#08071c' : '#d6d1fa'}
              roughness={0.5}
              metalness={0.65}
              transparent
              opacity={isDark ? 0.86 : 0.45}
            />
          </mesh>
          {/* Thin architectural vertical beacon strip */}
          <mesh position={[0, b.scale[1] * 0.12, b.scale[2] * 0.51]}>
            <boxGeometry args={[0.08, b.scale[1] * 0.68, 0.04]} />
            <meshBasicMaterial color={b.glow} transparent opacity={isDark ? 0.42 : 0.24} />
          </mesh>
        </group>
      ))}

      {/* Floating Shrine Lantern Pylons */}
      {!isMobile &&
        lanternPositions.map((pos, idx) => (
          <Float key={idx} speed={1.2 + (idx % 3) * 0.3} rotationIntensity={0.08} floatIntensity={0.35}>
            <group position={pos}>
              <mesh>
                <octahedronGeometry args={[0.28, 0]} />
                <meshBasicMaterial
                  color={idx % 2 === 0 ? '#d946ef' : '#3b82f6'}
                  transparent
                  opacity={isDark ? 0.82 : 0.52}
                />
              </mesh>
              <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.48, 0.02, 8, 24]} />
                <meshBasicMaterial color="#8b5cf6" transparent opacity={0.45} />
              </mesh>
            </group>
          </Float>
        ))}
    </group>
  );
};
