import React, { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollWorldState } from '../state/scrollStore';

interface GenesisWorldR3FProps {
  theme: 'dark' | 'light';
  className?: string;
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

const PALETTE = {
  dark: {
    bg: '#060612',
    fog: '#060612',
    floor: '#04040c',
    gridPrimary: '#d946ef',
    gridSecondary: '#4f46e5',
    pillar: '#0e0c26',
    stripA: '#d946ef',
    stripB: '#7c3aed',
    coreWire: '#ec4899',
    coreInner: '#4f46e5',
    coreEmissive: '#7c3aed',
    ring1: '#d946ef',
    ring2: '#3b82f6',
    ring3: '#8b5cf6',
    lightA: '#d946ef',
    lightB: '#2563eb',
    lightC: '#7c3aed',
    ambient: '#4f46e5',
    photoTint: '#b49bff',
    photoOpacity: 0.42,
    particleOpacity: 0.9,
  },
  light: {
    bg: '#eceafd',
    fog: '#eceafd',
    floor: '#e1defa',
    gridPrimary: '#7c3aed',
    gridSecondary: '#2563eb',
    pillar: '#c6bff4',
    stripA: '#c026d3',
    stripB: '#4f46e5',
    coreWire: '#7c3aed',
    coreInner: '#2563eb',
    coreEmissive: '#c026d3',
    ring1: '#c026d3',
    ring2: '#2563eb',
    ring3: '#6d28d9',
    lightA: '#c026d3',
    lightB: '#2563eb',
    lightC: '#7c3aed',
    ambient: '#6366f1',
    photoTint: '#9ea8f0',
    photoOpacity: 0.22,
    particleOpacity: 0.65,
  },
} as const;

function createRadialMaskTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 126);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.56, '#c4c4c4');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

const SceneContent: React.FC<{ theme: 'dark' | 'light'; isMobile: boolean }> = ({
  theme,
  isMobile,
}) => {
  const colors = PALETTE[theme];
  const { camera, scene } = useThree();

  const coreGroupRef = useRef<THREE.Group>(null);
  const coreWireRef = useRef<THREE.Mesh>(null);
  const innerCrystalRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const lightARef = useRef<THREE.PointLight>(null);
  const lightBRef = useRef<THREE.PointLight>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const entryProgress = useRef(0);
  const prefersReduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  useEffect(() => {
    scrollWorldState.theme = theme;
    scene.background = new THREE.Color(colors.bg);
  }, [theme, colors.bg, scene]);

  // Torii gate Z corridor
  const toriiPositions = useMemo(() => [8, -10, -28, -46, -64, -82], []);

  // Floating environment photo portals
  const radialAlphaMap = useMemo(() => createRadialMaskTexture(), []);
  const envSpecs = useMemo(
    () => [
      {
        src: isMobile
          ? '/assets/environments/pexels_tokyo_neon_rain-mobile.webp'
          : '/assets/environments/pexels_tokyo_neon_rain.webp',
        pos: [isMobile ? 0 : 8.2, 1.5, 2] as [number, number, number],
        scale: [14, 10, 1] as [number, number, number],
        rotY: -0.28,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_fushimi_inari_night-mobile.webp'
          : '/assets/environments/pexels_fushimi_inari_night.webp',
        pos: [isMobile ? -2 : -8.8, 2.2, -16] as [number, number, number],
        scale: [14, 10, 1] as [number, number, number],
        rotY: 0.32,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_sakura_lantern_night-mobile.webp'
          : '/assets/environments/pexels_sakura_lantern_night.webp',
        pos: [isMobile ? 2 : 8.8, 1.8, -34] as [number, number, number],
        scale: [11, 14, 1] as [number, number, number],
        rotY: -0.32,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_azumino_mist-mobile.webp'
          : '/assets/environments/pexels_azumino_mist.webp',
        pos: [isMobile ? -2 : -8.5, 1.8, -54] as [number, number, number],
        scale: [15, 10, 1] as [number, number, number],
        rotY: 0.3,
      },
      {
        src: isMobile
          ? '/assets/textures/pexels_crimson_clouds-mobile.webp'
          : '/assets/textures/pexels_crimson_clouds.webp',
        pos: [isMobile ? 1 : 8, 1.6, -74] as [number, number, number],
        scale: [15, 10, 1] as [number, number, number],
        rotY: -0.25,
      },
    ],
    [isMobile]
  );

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return envSpecs.map((spec) => {
      const tex = loader.load(spec.src);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }, [envSpecs]);

  useEffect(() => {
    return () => {
      radialAlphaMap.dispose();
      textures.forEach((t) => t.dispose());
    };
  }, [radialAlphaMap, textures]);

  // Multi-gradient particle buffer (royal blue, indigo, violet, magenta)
  const particleCount = isMobile ? 200 : 520;
  const { pGeo, pSpeeds } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const cols = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    const palette = [
      new THREE.Color('#2563eb'),
      new THREE.Color('#4f46e5'),
      new THREE.Color('#8b5cf6'),
      new THREE.Color('#d946ef'),
      new THREE.Color('#ec4899'),
    ];
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 36;
      positions[i * 3 + 1] = -3 + Math.random() * 19;
      positions[i * 3 + 2] = 28 - Math.random() * 130;
      speeds[i] = 0.28 + Math.random() * 0.7;
      const c = palette[i % palette.length];
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return { pGeo: geo, pSpeeds: speeds };
  }, [particleCount]);

  useEffect(() => {
    return () => {
      pGeo.dispose();
    };
  }, [pGeo]);

  // Floor GridHelper with disposal
  const gridHelper = useMemo(() => {
    const g = new THREE.GridHelper(180, 48, new THREE.Color(colors.gridPrimary), new THREE.Color(colors.gridSecondary));
    g.position.set(0, -3.48, -42);
    const m = g.material as THREE.LineBasicMaterial;
    m.transparent = true;
    m.opacity = theme === 'dark' ? 0.28 : 0.18;
    return g;
  }, [colors.gridPrimary, colors.gridSecondary, theme]);

  useEffect(() => {
    return () => {
      gridHelper.geometry.dispose();
      const mat = gridHelper.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    };
  }, [gridHelper]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.getElapsedTime();

    if (prefersReduced) {
      camera.position.set(0, 1.8, 22);
      camera.lookAt(0, 1.35, -4);
      if (coreGroupRef.current) {
        coreGroupRef.current.position.set(isMobile ? 0 : 4.2, 1.4, 8);
      }
      return;
    }

    scrollWorldState.smoothProgress += (scrollWorldState.progress - scrollWorldState.smoothProgress) * 0.08;
    scrollWorldState.clickPulse *= 0.92;
    entryProgress.current += (1 - entryProgress.current) * 0.04;

    const s = scrollWorldState.smoothProgress;
    const px = scrollWorldState.pointerX;
    const py = scrollWorldState.pointerY;
    const vel = Math.min(Math.abs(scrollWorldState.velocity) * 0.015, 0.45);

    const baseZ = 31 - entryProgress.current * 9.5;
    const camZ = baseZ - s * 96;
    const camX = Math.sin(s * Math.PI * 2.2) * 1.45 + px * 1.4;
    const camY = 1.65 + Math.sin(elapsed * 0.45) * 0.14 - py * 0.6;

    camera.position.set(camX, camY, camZ);
    camera.lookAt(px * 0.9, 1.35 - py * 0.42, camZ - 26);

    if (coreGroupRef.current) {
      const lateralShift = isMobile ? 0 : Math.cos(s * Math.PI * 2) * 4.5;
      coreGroupRef.current.position.set(
        camX * 0.55 + lateralShift,
        1.45 + Math.sin(s * Math.PI * 3) * 0.95,
        camZ - 14.2
      );
      const pulse = 1 + scrollWorldState.clickPulse * 0.34 + vel * 0.45;
      coreGroupRef.current.scale.setScalar(pulse);
    }

    if (coreWireRef.current) {
      coreWireRef.current.rotation.y = elapsed * 0.36 + s * Math.PI * 4 + px * 1.1;
      coreWireRef.current.rotation.x = elapsed * 0.22 + py * 0.95;
    }
    if (innerCrystalRef.current) {
      innerCrystalRef.current.rotation.y = -elapsed * 0.62 - s * Math.PI * 5;
      innerCrystalRef.current.rotation.z = elapsed * 0.42;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = elapsed * 0.45 + s * 3.4;
      ring1Ref.current.rotation.y = px * 1.3;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -elapsed * 0.52 - py * 1.3;
      ring2Ref.current.rotation.z = elapsed * 0.25;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.x = -elapsed * 0.35;
      ring3Ref.current.rotation.z = elapsed * 0.42 + s * 2.6;
    }

    if (lightARef.current) lightARef.current.position.set(camX + 4.5, 5.5, camZ - 10);
    if (lightBRef.current) lightBRef.current.position.set(camX - 4.5, 2.2, camZ - 12);

    if (particlesRef.current) {
      const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = attr.getY(i) + pSpeeds[i] * dt * (0.7 + vel * 2.4);
        if (y > 16) y = -3;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={[colors.fog, 0.019]} />

      <ambientLight color={colors.ambient} intensity={theme === 'dark' ? 0.75 : 1.05} />
      <pointLight ref={lightARef} color={colors.lightA} intensity={26} distance={72} decay={1.4} />
      <pointLight ref={lightBRef} color={colors.lightB} intensity={24} distance={72} decay={1.4} />
      <pointLight position={[0, 12, -30]} color={colors.lightC} intensity={20} distance={90} decay={1.3} />

      {/* Interactive Traveling 3D Energy Core */}
      <group ref={coreGroupRef}>
        <mesh ref={coreWireRef}>
          <icosahedronGeometry args={[2.18, 1]} />
          <meshBasicMaterial color={colors.coreWire} wireframe transparent opacity={0.48} />
        </mesh>

        <mesh ref={innerCrystalRef}>
          <octahedronGeometry args={[1.18, 0]} />
          <meshStandardMaterial
            color={colors.coreInner}
            emissive={colors.coreEmissive}
            emissiveIntensity={0.68}
            roughness={0.2}
            metalness={0.88}
            transparent
            opacity={0.82}
          />
        </mesh>

        <mesh ref={ring1Ref}>
          <torusGeometry args={[3.25, 0.04, 12, isMobile ? 48 : 84]} />
          <meshBasicMaterial color={colors.ring1} transparent opacity={0.62} />
        </mesh>

        <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[3.95, 0.03, 12, isMobile ? 48 : 84]} />
          <meshBasicMaterial color={colors.ring2} transparent opacity={0.5} />
        </mesh>

        <mesh ref={ring3Ref} rotation={[Math.PI / 2.2, Math.PI / 4, 0]}>
          <torusGeometry args={[4.65, 0.022, 10, isMobile ? 42 : 72]} />
          <meshBasicMaterial color={colors.ring3} transparent opacity={0.34} />
        </mesh>
      </group>

      {/* Reflective Midnight Floor + Perspective Neon Grid */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.5, -42]}>
        <planeGeometry args={[190, 240]} />
        <meshStandardMaterial color={colors.floor} roughness={0.42} metalness={0.65} />
      </mesh>
      <primitive object={gridHelper} />

      {/* Futuristic Torii Gate Corridor */}
      {toriiPositions.map((zPos, i) => (
        <group key={zPos} position={[0, 0, zPos]} rotation={[0, 0, (i % 2 === 0 ? 1 : -1) * 0.014]}>
          <mesh position={[-4.2, 1.5, 0]}>
            <boxGeometry args={[0.46, 10.6, 0.46]} />
            <meshStandardMaterial
              color={colors.pillar}
              roughness={0.38}
              metalness={0.55}
              transparent
              opacity={theme === 'dark' ? 1 : 0.48}
            />
          </mesh>
          <mesh position={[4.2, 1.5, 0]}>
            <boxGeometry args={[0.46, 10.6, 0.46]} />
            <meshStandardMaterial
              color={colors.pillar}
              roughness={0.38}
              metalness={0.55}
              transparent
              opacity={theme === 'dark' ? 1 : 0.48}
            />
          </mesh>
          <mesh position={[0, 6.7, 0]}>
            <boxGeometry args={[11.4, 0.56, 0.66]} />
            <meshStandardMaterial
              color={colors.pillar}
              roughness={0.38}
              metalness={0.55}
              transparent
              opacity={theme === 'dark' ? 1 : 0.48}
            />
          </mesh>
          <mesh position={[0, 5.2, 0]}>
            <boxGeometry args={[9.2, 0.34, 0.42]} />
            <meshStandardMaterial
              color={colors.pillar}
              roughness={0.38}
              metalness={0.55}
              transparent
              opacity={theme === 'dark' ? 1 : 0.48}
            />
          </mesh>
          <mesh position={[0, 5.02, 0]}>
            <boxGeometry args={[8.4, 0.09, 0.48]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? colors.stripA : colors.stripB}
              transparent
              opacity={theme === 'dark' ? 0.72 : 0.38}
            />
          </mesh>
        </group>
      ))}

      {/* Floating Feathered Environment Photo Portals */}
      {envSpecs.map((spec, idx) => (
        <mesh key={spec.src} position={spec.pos} scale={spec.scale} rotation={[0, spec.rotY, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={textures[idx]}
            color={colors.photoTint}
            alphaMap={radialAlphaMap}
            transparent
            opacity={colors.photoOpacity}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Multi-Gradient Energy Particles */}
      <points ref={particlesRef} geometry={pGeo}>
        <pointsMaterial
          size={isMobile ? 0.12 : 0.14}
          vertexColors
          transparent
          opacity={colors.particleOpacity}
          depthWrite={false}
        />
      </points>
    </>
  );
};

export const GenesisWorldR3F: React.FC<GenesisWorldR3FProps> = ({ theme, className = '' }) => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const fallback = (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none ${className}`}
      style={{
        background:
          theme === 'dark'
            ? 'radial-gradient(circle at 75% 30%, rgba(217,70,239,0.22), rgba(79,70,229,0.16) 40%, #060612 78%)'
            : 'radial-gradient(circle at 75% 30%, rgba(192,38,211,0.16), rgba(37,99,235,0.12) 40%, #eceafd 78%)',
      }}
    />
  );

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div aria-hidden="true" className={`fixed inset-0 z-0 pointer-events-none ${className}`}>
        <Canvas
          camera={{ fov: 52, near: 0.1, far: 240, position: [0, 1.8, 31] }}
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          gl={{
            antialias: !isMobile,
            alpha: false,
            powerPreference: 'high-performance',
          }}
        >
          <SceneContent theme={theme} isMobile={isMobile} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};
