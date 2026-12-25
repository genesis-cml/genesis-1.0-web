import React, { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { scrollWorldState } from '../../state/scrollStore';
import {
  sandFragmentShader,
  sandVertexShader,
  washiSkyFragmentShader,
  washiSkyVertexShader,
} from './shaders';

interface KyotoWorld3DProps {
  theme: 'light' | 'dark';
}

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

/**
 * 3-Tier Kyoto Pagoda Sculpture (Gojū-no-tō inspired)
 */
const PagodaSculpture: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const timber = isDark ? '#1e1915' : '#26201b';
  const roof = isDark ? '#161310' : '#1b1815';
  const shoji = isDark ? '#d4af6a' : '#f7f1e5';
  const accent = isDark ? '#e0533c' : '#c9382b';
  const gold = isDark ? '#d4af6a' : '#b8924a';

  const tiers = [
    { y: 0.4, body: 5.4, roof: 8.6, h: 2.3 },
    { y: 3.1, body: 4.1, roof: 6.9, h: 2.0 },
    { y: 5.5, body: 3.0, roof: 5.4, h: 1.8 },
  ];

  return (
    <group position={[0, -3.2, -14]}>
      {/* Raised Stone Foundation */}
      <mesh position={[0, -0.45, 0]}>
        <boxGeometry args={[8.4, 1.1, 8.4]} />
        <meshStandardMaterial color={isDark ? '#2a2520' : '#cfc6b8'} roughness={0.92} metalness={0.05} />
      </mesh>

      {tiers.map((t, i) => (
        <group key={i} position={[0, t.y, 0]}>
          {/* Core timber walls */}
          <mesh position={[0, t.h / 2, 0]}>
            <boxGeometry args={[t.body, t.h, t.body]} />
            <meshStandardMaterial color={timber} roughness={0.78} metalness={0.08} />
          </mesh>
          {/* Warm glowing Shoji paper windows */}
          <mesh position={[0, t.h / 2, t.body / 2 + 0.02]}>
            <planeGeometry args={[t.body * 0.62, t.h * 0.62]} />
            <meshBasicMaterial color={shoji} transparent opacity={isDark ? 0.55 : 0.72} />
          </mesh>
          <mesh position={[0, t.h / 2, -t.body / 2 - 0.02]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[t.body * 0.62, t.h * 0.62]} />
            <meshBasicMaterial color={shoji} transparent opacity={isDark ? 0.5 : 0.7} />
          </mesh>
          {/* Overhanging flared Japanese roof */}
          <mesh position={[0, t.h + 0.3, 0]} rotation={[0, Math.PI / 4, 0]}>
            <cylinderGeometry args={[t.body * 0.42, t.roof * 0.78, 0.78, 4]} />
            <meshStandardMaterial color={roof} roughness={0.62} metalness={0.18} />
          </mesh>
          {/* Vermilion eave trim band */}
          <mesh position={[0, t.h - 0.04, 0]}>
            <boxGeometry args={[t.body + 0.36, 0.14, t.body + 0.36]} />
            <meshBasicMaterial color={accent} transparent opacity={0.85} />
          </mesh>
        </group>
      ))}

      {/* Golden Sorin Spire */}
      <mesh position={[0, 9.2, 0]}>
        <cylinderGeometry args={[0.06, 0.18, 3.2, 12]} />
        <meshStandardMaterial color={gold} roughness={0.28} metalness={0.88} />
      </mesh>
      {[8.3, 8.8, 9.3, 9.8].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.32, 0.045, 8, 24]} />
          <meshStandardMaterial color={gold} roughness={0.25} metalness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Traditional Paper Lanterns (Andon) floating subtly around the garden
 */
const LanternField: React.FC<{ isDark: boolean; isMobile: boolean }> = ({ isDark, isMobile }) => {
  const lanterns = useMemo(
    () =>
      [
        [-8.5, 0.8, -6],
        [8.5, 1.4, -7],
        [-11, 2.2, -16],
        [10.5, 0.9, -18],
        [-7.5, 3.0, -24],
        [7.8, 2.6, -23],
      ].slice(0, isMobile ? 4 : 6) as [number, number, number][],
    [isMobile]
  );

  return (
    <group>
      {lanterns.map((pos, i) => (
        <Float key={i} speed={0.9 + (i % 3) * 0.25} floatIntensity={0.45} rotationIntensity={0.05}>
          <group position={pos}>
            <mesh>
              <cylinderGeometry args={[0.36, 0.36, 0.86, 12]} />
              <meshBasicMaterial
                color={isDark ? (i % 2 === 0 ? '#e0533c' : '#d4af6a') : '#c9382b'}
                transparent
                opacity={isDark ? 0.82 : 0.65}
              />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.08, 12]} />
              <meshStandardMaterial color="#161412" />
            </mesh>
            <mesh position={[0, -0.45, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.08, 12]} />
              <meshStandardMaterial color="#161412" />
            </mesh>
          </group>
        </Float>
      ))}
    </group>
  );
};

/**
 * Floating Hanging Scroll (Kakemono) Art Frames using existing Pexels WebP assets
 */
const KakemonoGallery: React.FC<{ isDark: boolean; isMobile: boolean }> = ({
  isDark,
  isMobile,
}) => {
  const specs = useMemo(
    () =>
      [
        {
          src: isMobile
            ? '/assets/environments/pexels_sakura_lantern_night-mobile.webp'
            : '/assets/environments/pexels_sakura_lantern_night.webp',
          pos: [isMobile ? 5.2 : 12.2, 2.2, -10] as [number, number, number],
          rotY: -0.45,
        },
        {
          src: isMobile
            ? '/assets/environments/pexels_azumino_mist-mobile.webp'
            : '/assets/environments/pexels_azumino_mist.webp',
          pos: [isMobile ? -5.6 : -12.4, 2.4, -18] as [number, number, number],
          rotY: 0.48,
        },
      ],
    [isMobile]
  );

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return specs.map((s) => {
      const t = loader.load(s.src);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  }, [specs]);

  useEffect(() => {
    return () => {
      textures.forEach((t) => t.dispose());
    };
  }, [textures]);

  return (
    <group>
      {specs.map((spec, idx) => (
        <Float key={spec.src} speed={0.8} floatIntensity={0.28} rotationIntensity={0.03}>
          <group position={spec.pos} rotation={[0, spec.rotY, 0]}>
            {/* Backing silk border */}
            <mesh position={[0, 0, -0.04]}>
              <boxGeometry args={[4.4, 6.2, 0.06]} />
              <meshStandardMaterial color={isDark ? '#241f1a' : '#e6ddd0'} roughness={0.9} />
            </mesh>
            {/* Hanging scroll image */}
            <mesh>
              <planeGeometry args={[3.9, 5.2]} />
              <meshBasicMaterial
                map={textures[idx]}
                color={isDark ? '#d8cfc0' : '#f4eee4'}
                transparent
                opacity={isDark ? 0.62 : 0.72}
              />
            </mesh>
            {/* Top & bottom wooden scroll rods */}
            <mesh position={[0, 3.15, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 4.9, 10]} />
              <meshStandardMaterial color="#161412" roughness={0.6} />
            </mesh>
            <mesh position={[0, -3.15, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 4.9, 10]} />
              <meshStandardMaterial color="#161412" roughness={0.6} />
            </mesh>
          </group>
        </Float>
      ))}
    </group>
  );
};

const KyotoRig: React.FC<{ theme: 'light' | 'dark'; isMobile: boolean }> = ({
  theme,
  isMobile,
}) => {
  const isDark = theme === 'dark';
  const { camera } = useThree();
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const sandMatRef = useRef<THREE.ShaderMaterial>(null);

  const prefersReduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uIsDark: { value: isDark ? 1 : 0 },
      uSkyTop: { value: new THREE.Color(isDark ? '#12100e' : '#ede6d9') },
      uSkyHorizon: { value: new THREE.Color(isDark ? '#241c17' : '#f6f1e8') },
      uInkMist: { value: new THREE.Color(isDark ? '#0b0a09' : '#1f3a5f') },
      uSunColor: { value: new THREE.Color(isDark ? '#e0533c' : '#c9382b') },
      uGoldColor: { value: new THREE.Color(isDark ? '#d4af6a' : '#b8924a') },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const sandUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPulse: { value: 0 },
      uBase: { value: new THREE.Color(isDark ? '#161310' : '#efe9de') },
      uLine: { value: new THREE.Color(isDark ? '#d4af6a' : '#9c8f7b') },
      uGold: { value: new THREE.Color(isDark ? '#d4af6a' : '#b8924a') },
      uFog: { value: new THREE.Color(isDark ? '#181410' : '#f4efe6') },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    scrollWorldState.theme = theme;
    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uIsDark.value = isDark ? 1 : 0;
      skyMatRef.current.uniforms.uSkyTop.value.set(isDark ? '#12100e' : '#ede6d9');
      skyMatRef.current.uniforms.uSkyHorizon.value.set(isDark ? '#241c17' : '#f6f1e8');
      skyMatRef.current.uniforms.uInkMist.value.set(isDark ? '#0b0a09' : '#1f3a5f');
      skyMatRef.current.uniforms.uSunColor.value.set(isDark ? '#e0533c' : '#c9382b');
      skyMatRef.current.uniforms.uGoldColor.value.set(isDark ? '#d4af6a' : '#b8924a');
    }
    if (sandMatRef.current) {
      sandMatRef.current.uniforms.uBase.value.set(isDark ? '#161310' : '#efe9de');
      sandMatRef.current.uniforms.uLine.value.set(isDark ? '#d4af6a' : '#9c8f7b');
      sandMatRef.current.uniforms.uGold.value.set(isDark ? '#d4af6a' : '#b8924a');
      sandMatRef.current.uniforms.uFog.value.set(isDark ? '#181410' : '#f4efe6');
    }
  }, [isDark, theme]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    if (prefersReduced) {
      camera.position.set(12, 3.8, 12);
      camera.lookAt(0, 1.8, -14);
      return;
    }

    scrollWorldState.smoothProgress +=
      (scrollWorldState.progress - scrollWorldState.smoothProgress) * 0.065;
    scrollWorldState.clickPulse *= 0.93;

    const s = scrollWorldState.smoothProgress;
    const px = scrollWorldState.pointerX;
    const py = scrollWorldState.pointerY;

    // Graceful orbital glide around the Kyoto Pagoda & Zen Garden
    const angle = -0.38 + s * Math.PI * 1.15;
    const radius = isMobile ? 28 : 25 - Math.sin(s * Math.PI) * 5;
    const camX = Math.sin(angle) * radius + px * (isMobile ? 0.5 : 1.5);
    const camZ = -14 + Math.cos(angle) * radius;
    const camY = 2.6 + Math.sin(s * Math.PI * 1.6) * 3.4 - py * 0.65;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(px * 0.8, 1.4 - py * 0.4, -14);

    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uTime.value = t;
      skyMatRef.current.uniforms.uScroll.value = s;
    }
    if (sandMatRef.current) {
      sandMatRef.current.uniforms.uTime.value = t;
      sandMatRef.current.uniforms.uScroll.value = s;
      sandMatRef.current.uniforms.uPulse.value = scrollWorldState.clickPulse;
    }
  });

  return (
    <>
      <fog attach="fog" args={[isDark ? '#181410' : '#f4efe6', 26, 96]} />

      <ambientLight color={isDark ? '#f5e6d3' : '#fffaf0'} intensity={isDark ? 0.65 : 1.15} />
      <directionalLight
        position={[12, 18, 14]}
        color={isDark ? '#ffd9b3' : '#fff7e8'}
        intensity={isDark ? 1.25 : 1.4}
      />
      <pointLight position={[0, 4, -10]} color="#c9382b" intensity={isDark ? 18 : 6} distance={36} />

      {/* Custom GLSL Washi Mist & Vermilion Sun/Moon Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[140, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={washiSkyVertexShader}
          fragmentShader={washiSkyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Custom GLSL Karesansui Zen Raked Sand Garden */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.5, -14]}>
        <planeGeometry args={[180, 180, 1, 1]} />
        <shaderMaterial
          ref={sandMatRef}
          vertexShader={sandVertexShader}
          fragmentShader={sandFragmentShader}
          uniforms={sandUniforms}
        />
      </mesh>

      <PagodaSculpture isDark={isDark} />
      <LanternField isDark={isDark} isMobile={isMobile} />
      <KakemonoGallery isDark={isDark} isMobile={isMobile} />

      {/* Subtle Floating Gold Leaf / Sakura Petals */}
      <Sparkles
        count={isMobile ? 45 : 120}
        scale={[34, 14, 34]}
        position={[0, 3.5, -14]}
        size={isMobile ? 2.4 : 3.2}
        speed={0.28}
        opacity={isDark ? 0.62 : 0.48}
        color={isDark ? '#d4af6a' : '#c9382b'}
      />
    </>
  );
};

export const KyotoWorld3D: React.FC<KyotoWorld3DProps> = ({ theme }) => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const fallback = (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background: theme === 'dark' ? '#12100e' : '#f4efe6',
      }}
    />
  );

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <Canvas
          camera={{ fov: isMobile ? 54 : 44, near: 0.1, far: 220, position: [12, 3.8, 12] }}
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          gl={{ antialias: !isMobile, alpha: false, powerPreference: 'high-performance' }}
        >
          <KyotoRig theme={theme} isMobile={isMobile} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};
