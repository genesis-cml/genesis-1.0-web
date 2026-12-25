import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, useTexture } from '@react-three/drei';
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

const DISTRICT_COLORS = [
  '#38BDF8', // 0: Home - Electric Town (Aqua)
  '#A855F7', // 1: Domains - Anime District (Purple)
  '#F43F5E', // 2: Prizes - Arcade District (Crimson)
  '#22D3EE', // 3: Guidelines - Technology Centre (Cyan)
  '#3B82F6', // 4: Timeline - Shibuya Crossing (Ultramarine)
  '#C084FC', // 5: Sponsors - Electric Tower (Violet)
  '#F59E0B', // 6: FAQ - Manga Café (Warm Amber)
];

function TexturedBillboard({
  url,
  position,
  rotation = [0, 0, 0],
  size = [10, 5.6],
  frameColor = '#38BDF8',
}: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  frameColor?: string;
}) {
  const texture = useTexture(url);
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
  }, [texture]);

  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.14]}>
        <boxGeometry args={[size[0] + 0.35, size[1] + 0.35, 0.2]} />
        <meshStandardMaterial color="#0A0E1C" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[size[0] + 0.16, size[1] + 0.16]} />
        <meshBasicMaterial color={frameColor} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={size} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function AnimeCharacterStandee({
  url,
  position,
  rotation = [0, 0, 0],
  scale = [3.2, 5.4],
  rimColor = '#38BDF8',
}: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number];
  rimColor?: string;
}) {
  const texture = useTexture(url);
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
  }, [texture]);

  return (
    <group position={position} rotation={rotation}>
      {/* Subtle rim aura behind character for foreground/background separation */}
      <mesh position={[0, scale[1] * 0.45, -0.12]}>
        <planeGeometry args={[scale[0] * 0.9, scale[1] * 0.9]} />
        <meshBasicMaterial color={rimColor} transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <mesh position={[0, scale[1] * 0.5, 0]}>
        <planeGeometry args={scale} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.15}
          roughness={0.6}
          metalness={0.05}
          emissive={rimColor}
          emissiveIntensity={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

const AkihabaraScene: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  const { camera, advance } = useThree();
  const trainRef = useRef<THREE.Mesh>(null);
  const districtLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    registerR3FAdvance(advance);
    return () => registerR3FAdvance(null);
  }, [advance]);

  // Continuous camera spline weaving through all 7 districts (z = 22 -> -242)
  const cameraCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.4, 2.5, 22),    // 0: Home - Electric Town
        new THREE.Vector3(-1.4, 2.7, -34),  // 1: Domains - Anime District
        new THREE.Vector3(1.5, 2.4, -78),   // 2: Prizes - Arcade District
        new THREE.Vector3(-1.1, 3.1, -120), // 3: Guidelines - Technology Centre
        new THREE.Vector3(0.0, 4.2, -158),  // 4: Timeline - Shibuya Crossing
        new THREE.Vector3(1.8, 3.6, -198),  // 5: Sponsors - Electric Tower
        new THREE.Vector3(0.0, 2.6, -236),  // 6: FAQ - Manga Café
      ]),
    []
  );

  // Interconnected procedural Akihabara buildings along both sides of the avenue
  const buildings = useMemo(() => {
    const count = isMobile ? 48 : 88;
    const items: {
      pos: [number, number, number];
      scale: [number, number, number];
      accent: string;
      stripX: number;
      hasAwning: boolean;
    }[] = [];

    for (let i = 0; i < count; i++) {
      const district = Math.min(6, Math.floor((i / count) * 7));
      const side = i % 2 === 0 ? -1 : 1;
      const z = 18 - i * (276 / count);
      // Widen street dramatically at Shibuya Crossing (z around -164)
      const isShibuya = z < -148 && z > -182;
      const roadHalfWidth = isShibuya ? 15.5 : 8.5;
      const x = side * (roadHalfWidth + ((i * 4.7) % 10));
      const h = district === 5 ? 24 + ((i * 13) % 24) : 10 + ((i * 17) % 22);
      const w = 3.2 + ((i * 2.9) % 3.4);
      const d = 3.4 + ((i * 2.3) % 3.8);

      items.push({
        pos: [x, h / 2 - 0.1, z],
        scale: [w, h, d],
        accent: DISTRICT_COLORS[district],
        stripX: -side * (w * 0.505),
        hasAwning: i % 3 === 0 && !isShibuya,
      });
    }
    return items;
  }, [isMobile]);

  // Warm lanterns for the Manga Café district (z = -236 to -252)
  const lanterns = useMemo(() => {
    const count = isMobile ? 8 : 14;
    return Array.from({ length: count }, (_, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      return {
        pos: [side * (2.6 + (idx % 3) * 1.4), 4.8 + (idx % 2) * 0.9, -234 - idx * 1.6] as [
          number,
          number,
          number
        ],
        color: idx % 2 === 0 ? '#F59E0B' : '#EF4444',
      };
    });
  }, [isMobile]);

  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const tempLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollWorldState.smoothProgress +=
      (scrollWorldState.progress - scrollWorldState.smoothProgress) * Math.min(1, dt * 6.5);

    const s = THREE.MathUtils.clamp(scrollWorldState.smoothProgress, 0, 0.995);
    const px = scrollWorldState.pointerX;
    const py = scrollWorldState.pointerY;

    cameraCurve.getPointAt(s, tempPos);
    const lookT = Math.min(0.999, s + 0.055);
    cameraCurve.getPointAt(lookT, tempLook);

    camera.position.set(
      tempPos.x + px * (isMobile ? 0.35 : 1.05),
      tempPos.y - py * 0.35,
      tempPos.z
    );
    camera.lookAt(
      tempLook.x + px * (isMobile ? 0.6 : 1.6),
      tempLook.y - 0.3 - py * 0.45,
      tempLook.z - 8
    );

    if (districtLightRef.current) {
      const idx = Math.min(6, Math.floor(s * 7));
      districtLightRef.current.position.set(tempPos.x, tempPos.y + 3, tempPos.z - 10);
      districtLightRef.current.color.set(DISTRICT_COLORS[idx]);
    }

    if (trainRef.current) {
      const cycle = ((state.clock.elapsedTime * 14) % 90) - 45;
      trainRef.current.position.x = cycle;
    }
  });

  return (
    <>
      <color attach="background" args={['#050712']} />
      <fogExp2 attach="fog" args={['#050712', 0.017]} />

      <ambientLight intensity={0.42} color="#1E293B" />
      <directionalLight position={[14, 28, 12]} intensity={0.75} color="#7DD3FC" />
      <pointLight ref={districtLightRef} intensity={26} distance={55} decay={1.6} color="#38BDF8" />

      {/* Continuous wet dark asphalt boulevard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -120]}>
        <planeGeometry args={[64, 340]} />
        <meshStandardMaterial color="#060A15" metalness={0.62} roughness={0.26} />
      </mesh>

      {/* Glowing aqua & ultramarine curb rails */}
      {[-7.4, 7.4].map((x) => (
        <mesh key={x} position={[x, 0.06, -120]}>
          <boxGeometry args={[0.18, 0.12, 320]} />
          <meshBasicMaterial color={x < 0 ? '#38BDF8' : '#A855F7'} />
        </mesh>
      ))}

      {/* Elevated Akihabara Yamanote-style rail viaduct + moving illuminated train */}
      <group position={[0, 10.5, -14]}>
        <mesh>
          <boxGeometry args={[86, 1.3, 3.8]} />
          <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh ref={trainRef} position={[0, 1.25, 0]}>
          <boxGeometry args={[20, 1.2, 1.6]} />
          <meshStandardMaterial
            color="#E2E8F0"
            emissive="#38BDF8"
            emissiveIntensity={1.6}
            metalness={0.4}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Technology Centre illuminated glass ribs (z ≈ -126) */}
      {[-118, -126, -134].map((z) => (
        <group key={z} position={[0, 6.2, z]}>
          <mesh position={[-7.8, 0, 0]}>
            <boxGeometry args={[0.25, 12.4, 0.4]} />
            <meshBasicMaterial color="#22D3EE" />
          </mesh>
          <mesh position={[7.8, 0, 0]}>
            <boxGeometry args={[0.25, 12.4, 0.4]} />
            <meshBasicMaterial color="#3B82F6" />
          </mesh>
          <mesh position={[0, 6.1, 0]}>
            <boxGeometry args={[15.8, 0.25, 0.4]} />
            <meshBasicMaterial color="#22D3EE" />
          </mesh>
        </group>
      ))}

      {/* Shibuya Scramble Crossing crosswalk stripes (z ≈ -164) */}
      <group position={[0, 0.03, -164]}>
        {[-6, -3.5, -1, 1.5, 4, 6.5].map((x) => (
          <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0, 0]}>
            <planeGeometry args={[1.1, 11]} />
            <meshBasicMaterial color="#E2E8F0" transparent opacity={0.78} />
          </mesh>
        ))}
        {/* Pedestrian signal gantry */}
        <mesh position={[-9.5, 4.5, -6]}>
          <boxGeometry args={[0.35, 9, 0.35]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
        <mesh position={[-9.5, 8.2, -5.7]}>
          <boxGeometry args={[2.2, 0.9, 0.3]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
      </group>

      {/* Sponsors Electric Tower centerpiece (z ≈ -208) */}
      <group position={[0, 24, -214]}>
        <mesh>
          <boxGeometry args={[11, 48, 11]} />
          <meshStandardMaterial
            color="#0B1226"
            metalness={0.85}
            roughness={0.18}
            emissive="#1E1B4B"
            emissiveIntensity={0.45}
          />
        </mesh>
        {[-5.6, 5.6].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.24, 48, 0.24]} />
            <meshBasicMaterial color="#C084FC" />
          </mesh>
        ))}
      </group>

      {/* Manga Café warm lantern canopy (z ≈ -236 to -252) */}
      <group>
        <pointLight position={[0, 5.5, -242]} intensity={24} distance={34} color="#F59E0B" />
        {lanterns.map((l, idx) => (
          <mesh key={idx} position={l.pos}>
            <sphereGeometry args={[0.34, 12, 12]} />
            <meshBasicMaterial color={l.color} />
          </mesh>
        ))}
      </group>

      {/* Interconnected city architecture */}
      {buildings.map((b, idx) => (
        <group key={idx} position={b.pos}>
          <mesh>
            <boxGeometry args={b.scale} />
            <meshStandardMaterial color="#0A1022" metalness={0.48} roughness={0.42} />
          </mesh>
          <mesh position={[b.stripX, 0, 0]}>
            <boxGeometry args={[0.14, b.scale[1] * 0.92, 0.28]} />
            <meshBasicMaterial color={b.accent} />
          </mesh>
          {b.hasAwning && (
            <mesh position={[b.stripX * 1.15, -b.scale[1] * 0.34, 0]}>
              <boxGeometry args={[1.4, 0.18, b.scale[2] * 0.85]} />
              <meshBasicMaterial color={b.accent} />
            </mesh>
          )}
        </group>
      ))}

      {/* Environmental Billboards & Anime Character Integration */}
      <Suspense fallback={null}>
        {/* Electric Town Hero Billboards & Foreground Character */}
        <TexturedBillboard
          url="/assets/anime_scenes/akihabara_anime_night.jpg"
          position={[-7.8, 7.2, 3]}
          rotation={[0, 0.38, 0]}
          size={[7.6, 4.4]}
          frameColor="#38BDF8"
        />
        <AnimeCharacterStandee
          url="/assets/anime/male_aoto_shine.webp"
          position={[4.2, 0, 9.5]}
          rotation={[0, -0.35, 0]}
          scale={[3.2, 5.4]}
          rimColor="#38BDF8"
        />

        {/* Rooftop / Elevated Character */}
        <AnimeCharacterStandee
          url="/assets/anime/male_aoto_calm.webp"
          position={[-7.5, 9.5, -24]}
          rotation={[0, 0.45, 0]}
          scale={[2.6, 4.4]}
          rimColor="#A855F7"
        />

        {/* Domains — Anime District */}
        <TexturedBillboard
          url="/assets/anime_scenes/anime_squad_dark.jpg"
          position={[7.8, 6.2, -44]}
          rotation={[0, -0.4, 0]}
          size={[8.2, 4.8]}
          frameColor="#A855F7"
        />
        <AnimeCharacterStandee
          url="/assets/anime/male_sora_casual.webp"
          position={[-4.6, 0, -40]}
          rotation={[0, 0.4, 0]}
          scale={[2.9, 4.9]}
          rimColor="#A855F7"
        />

        {/* Prizes — Arcade District */}
        <TexturedBillboard
          url="/assets/anime_scenes/ramen_bar_anime.jpg"
          position={[-7.6, 5.4, -86]}
          rotation={[0, 0.36, 0]}
          size={[8.0, 4.6]}
          frameColor="#F43F5E"
        />
        <AnimeCharacterStandee
          url="/assets/anime/male_sora_uniform.webp"
          position={[4.8, 0, -82]}
          rotation={[0, -0.38, 0]}
          scale={[2.9, 4.9]}
          rimColor="#F43F5E"
        />

        {/* FAQ — Manga Café Interior Backdrop */}
        <TexturedBillboard
          url="/assets/akihabara/manga_cafe.jpg"
          position={[0, 4.4, -252]}
          rotation={[0, 0, 0]}
          size={[15, 8.6]}
          frameColor="#F59E0B"
        />
      </Suspense>

      <Sparkles
        count={isMobile ? 28 : 65}
        scale={[26, 16, 260]}
        position={[0, 7, -120]}
        size={1.6}
        speed={0.25}
        color="#38BDF8"
        opacity={0.45}
      />
    </>
  );
};

export const AkihabaraCity3D: React.FC<{ isMobile: boolean; reducedMotion: boolean }> = ({
  isMobile,
  reducedMotion,
}) => {
  const fallback = (
    <div
      className="fixed inset-0 z-0 bg-cover bg-center"
      style={{
        backgroundImage:
          'linear-gradient(180deg, rgba(5,7,18,0.72) 0%, rgba(12,18,44,0.88) 100%), url(/assets/anime_scenes/akihabara_anime_night.jpg)',
      }}
    />
  );

  if (reducedMotion) return fallback;

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          frameloop="demand"
          shadows={false}
          dpr={isMobile ? [1, 1.35] : [1, 1.75]}
          camera={{ position: [0.4, 2.5, 22], fov: isMobile ? 58 : 48, near: 0.2, far: 260 }}
          gl={{ antialias: !isMobile, powerPreference: 'high-performance', alpha: false }}
        >
          <AkihabaraScene isMobile={isMobile} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
