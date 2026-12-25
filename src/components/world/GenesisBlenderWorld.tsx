import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GENESIS_CONFIG } from '../../config/genesisConfig';
import { DOMAINS } from '../../data/genesisData';
import { registerR3FAdvance, scrollWorldState } from '../../state/scrollStore';
import {
  createAlleyKanbanTexture,
  createButton3DTexture,
  createHeroToriiSignTexture,
  createTowerTierTexture,
  createTrackHoloTexture,
} from './worldTextures';

useGLTF.preload(GENESIS_CONFIG.assets.chapters.skyline);
useGLTF.preload(GENESIS_CONFIG.assets.chapters.cameraRig);
useGLTF.preload(GENESIS_CONFIG.assets.chapters.ch1);
useGLTF.preload(GENESIS_CONFIG.assets.chapters.ch2);

interface GenesisBlenderWorldProps {
  onSelectTrack: (trackId: string) => void;
  onOpenRegister: (domainId?: string) => void;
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

const ChapterGLB: React.FC<{ url: string }> = ({ url }) => {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
};

const BlenderCameraController: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  const { camera, scene, gl, size, advance } = useThree();
  const gltf = useGLTF(GENESIS_CONFIG.assets.chapters.cameraRig);

  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf.scene]);
  const action = useMemo(() => {
    if (!gltf.animations.length) return null;
    const act = mixer.clipAction(gltf.animations[0]);
    act.play();
    return act;
  }, [gltf.animations, mixer]);

  const bakedCam = useMemo<THREE.Object3D | null>(() => {
    let found: THREE.Object3D | null = null;
    gltf.scene.traverse((o) => {
      if ((o as THREE.Camera).isCamera || o.name.includes('GenesisCam')) {
        found = o;
      }
    });
    return found;
  }, [gltf.scene]);

  useEffect(() => {
    registerR3FAdvance(advance);
    return () => registerR3FAdvance(null);
  }, [advance]);

  const fx = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.setSize(size.width, size.height);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      isMobile ? 0.24 : 0.34,
      0.48,
      0.86
    );
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return { composer, bloom };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, isMobile]);

  useEffect(() => {
    fx.composer.setSize(size.width, size.height);
    fx.bloom.setSize(size.width, size.height);
  }, [fx, size.width, size.height]);

  useEffect(() => () => fx.composer.dispose(), [fx]);

  const camWorldPos = useMemo(() => new THREE.Vector3(), []);
  const camWorldQuat = useMemo(() => new THREE.Quaternion(), []);
  const parallaxEuler = useMemo(() => new THREE.Euler(), []);
  const parallaxQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollWorldState.smoothProgress +=
      (scrollWorldState.progress - scrollWorldState.smoothProgress) * Math.min(1, dt * 8.5);

    if (action && bakedCam) {
      const dur = action.getClip().duration || 15;
      const t = Math.min(Math.max(scrollWorldState.smoothProgress, 0), 0.998) * dur;
      mixer.setTime(t);
      bakedCam.updateMatrixWorld(true);
      bakedCam.getWorldPosition(camWorldPos);
      bakedCam.getWorldQuaternion(camWorldQuat);

      const px = scrollWorldState.pointerX;
      const py = scrollWorldState.pointerY;
      parallaxEuler.set(-py * (isMobile ? 0.025 : 0.045), -px * (isMobile ? 0.035 : 0.065), 0, 'YXZ');
      parallaxQuat.setFromEuler(parallaxEuler);

      camera.position.copy(camWorldPos);
      camera.quaternion.copy(camWorldQuat).multiply(parallaxQuat);

      // Subtle cinematic FOV surge on fast scroll
      const persp = camera as THREE.PerspectiveCamera;
      const baseFov = isMobile ? 54 : 40;
      const targetFov = baseFov + Math.min(Math.abs(scrollWorldState.velocity) * 0.35, 5.5);
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        persp.fov += (targetFov - persp.fov) * 0.12;
        persp.updateProjectionMatrix();
      }
    }

    fx.composer.render();
  }, 1);

  return <primitive object={gltf.scene} visible={false} />;
};

/** 3D Instanced Drifting Crimson Sakura Petals & Rising Embers */
const CrimsonSakuraPetals3D: React.FC<{ isMobile: boolean }> = ({ isMobile }) => {
  const count = isMobile ? 90 : 220;
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const petals = useMemo(() => {
    return Array.from({ length: count }, () => ({
      x: (Math.random() - 0.5) * 26,
      y: -8 + Math.random() * 175,
      z: -2 + Math.random() * 18,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      speedZ: 0.4 + Math.random() * 0.9,
      sway: 0.5 + Math.random() * 1.2,
      scale: 0.08 + Math.random() * 0.09,
    }));
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const p = petals[i];
      p.z -= p.speedZ * dt;
      if (p.z < -3) p.z = 16;
      dummy.position.set(
        p.x + Math.sin(t * p.sway + i) * 0.65,
        p.y + Math.cos(t * 0.4 + i) * 0.35,
        p.z
      );
      dummy.rotation.set(p.rx + t * 0.8, p.ry + t * 0.6, p.rz + t * 0.5);
      dummy.scale.set(p.scale, p.scale * 1.45, p.scale * 0.25);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color="#FF2A3B" transparent opacity={0.78} side={THREE.DoubleSide} />
    </instancedMesh>
  );
};

/** Rotating Shrine Floor Runes & Portal Halo Rings */
const AnimatedShrineRunes: React.FC = () => {
  const ch1SealRef = useRef<THREE.Mesh>(null);
  const hallRingsRef = useRef<(THREE.Mesh | null)[]>([]);
  const portalRingsRef = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ch1SealRef.current) {
      ch1SealRef.current.rotation.z = t * 0.18;
    }
    hallRingsRef.current.forEach((m, i) => {
      if (m) m.rotation.z = t * (i % 2 === 0 ? 0.35 : -0.35);
    });
    portalRingsRef.current.forEach((m, i) => {
      if (m) {
        m.rotation.z = t * (0.25 + i * 0.15) * (i % 2 === 0 ? 1 : -1);
      }
    });
  });

  const trackSpots: [number, number, number][] = [
    [-4.8, 55.0, -2.25],
    [4.8, 58.0, -2.25],
    [-4.6, 62.5, -2.25],
    [4.6, 66.0, -2.25],
    [0.0, 70.5, -2.25],
  ];

  return (
    <group>
      {/* Rotating Crimson Seal Ring behind Ch1 Giant Torii */}
      <mesh ref={ch1SealRef} position={[0, 10.5, 6.0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 6.05, 64]} />
        <meshBasicMaterial color="#FF2A3B" transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>

      {/* Hologram Floor Runes under each of the 5 Track Monoliths in Ch3 */}
      {trackSpots.map((pos, i) => (
        <mesh
          key={i}
          ref={(el) => {
            hallRingsRef.current[i] = el;
          }}
          position={pos}
        >
          <ringGeometry args={[1.4, 1.56, 32]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#FF2A3B' : '#B80F1E'} transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* Counter-Rotating Energy Rings at Ch6 Portal */}
      {[4.4, 6.2, 8.1].map((rad, i) => (
        <mesh
          key={rad}
          ref={(el) => {
            portalRingsRef.current[i] = el;
          }}
          position={[0, 159.5, 13.8]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[rad, rad + 0.09, 48, 1, 0, Math.PI * 1.45]} />
          <meshBasicMaterial color="#FF2A3B" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/** Physical 3D Signage inside the Pitch Red World */
const WorldDiegeticSignage: React.FC<{
  onSelectTrack: (trackId: string) => void;
  onOpenRegister: (domainId?: string) => void;
}> = ({ onSelectTrack, onOpenRegister }) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.cursor = hoveredKey ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredKey]);

  const heroSignTex = useMemo(() => createHeroToriiSignTexture(), []);
  const regBtnTex = useMemo(() => createButton3DTexture('REGISTER  ↗', '#FF2A3B'), []);
  const alleyTextures = useMemo(
    () => [
      createAlleyKanbanTexture('01', '開発時間', '36H', 'BUILD WINDOW', '#FF2A3B'),
      createAlleyKanbanTexture('02', '技術領域', '05', 'DOMAINS', '#B80F1E'),
      createAlleyKanbanTexture('03', '賞金総額', '$10K', 'PRIZE POOL', '#FF2A3B'),
      createAlleyKanbanTexture('04', '参加人数', '2–4', 'PER SQUAD', '#B80F1E'),
    ],
    []
  );

  const trackTextures = useMemo(
    () =>
      DOMAINS.map((d, i) =>
        createTrackHoloTexture(
          d.index,
          d.title,
          d.jpTitle,
          d.focusAreas,
          i % 2 === 0 ? '#FF2A3B' : '#D91424'
        )
      ),
    []
  );

  const bridgeTextures = useMemo(
    () =>
      GENESIS_CONFIG.timelineMilestones.map((m, i) =>
        createTowerTierTexture(
          `STEP ${m.step}`,
          m.label,
          m.status,
          i % 2 === 0 ? '#FF2A3B' : '#B80F1E'
        )
      ),
    []
  );

  const towerTextures = useMemo(
    () => [
      createTowerTierTexture('GRAND PRIZE · 最優秀賞', '$4,500', 'Autonomous AI · Open Protocols', '#FF2A3B'),
      createTowerTierTexture('RUNNER UP · 準優勝', '$2,500', 'Cybersecurity · Spatial WebGL', '#D91424'),
      createTowerTierTexture('THIRD PLACE · 第三位', '$1,250', 'Civic & Open Hardware', '#FF2A3B'),
      createTowerTierTexture('DOMAIN BONUSES · 各領域', '$350 × 5', 'Best in Track · Motion · Open-Source', '#D91424'),
      createTowerTierTexture('SPONSORS · 協賛体制', 'PARTNERS', 'Title Patron · Domain Partners · Infra', '#FF2A3B'),
    ],
    []
  );

  useEffect(() => {
    return () => {
      heroSignTex.dispose();
      regBtnTex.dispose();
      alleyTextures.forEach((t) => t.dispose());
      trackTextures.forEach((t) => t.dispose());
      bridgeTextures.forEach((t) => t.dispose());
      towerTextures.forEach((t) => t.dispose());
    };
  }, [heroSignTex, regBtnTex, alleyTextures, trackTextures, bridgeTextures, towerTextures]);

  const trackSlots: { pos: [number, number, number]; rotZ: number }[] = [
    { pos: [-4.8, 55.0, 0.2], rotZ: 0.32 },
    { pos: [4.8, 58.0, 0.2], rotZ: -0.32 },
    { pos: [-4.6, 62.5, 0.3], rotZ: 0.28 },
    { pos: [4.6, 66.0, 0.3], rotZ: -0.28 },
    { pos: [0.0, 70.5, 0.45], rotZ: 0.0 },
  ];

  return (
    <group>
      {/* CH2: 4 Alley Kanban Boards */}
      {[
        { pos: [-3.55, 20.5 - 1.2, -0.3 + 5.4] as [number, number, number], rotZ: Math.PI / 2, tex: alleyTextures[0] },
        { pos: [3.55, 27.5 - 1.2, -0.85 + 5.4] as [number, number, number], rotZ: -Math.PI / 2, tex: alleyTextures[1] },
        { pos: [-3.55, 34.5 - 1.2, -1.4 + 5.4] as [number, number, number], rotZ: Math.PI / 2, tex: alleyTextures[2] },
        { pos: [3.55, 41.0 - 1.2, -1.95 + 5.4] as [number, number, number], rotZ: -Math.PI / 2, tex: alleyTextures[3] },
      ].map((k, idx) => (
        <mesh key={idx} position={k.pos} rotation={[Math.PI / 2, k.rotZ, 0]}>
          <planeGeometry args={[0.92, 2.25]} />
          <meshBasicMaterial map={k.tex} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* CH3: All 5 Domains Displayed on the 3D Hologram Monoliths */}
      {DOMAINS.map((domain, idx) => {
        const slot = trackSlots[idx];
        const isHov = hoveredKey === domain.id;
        return (
          <group
            key={domain.id}
            position={slot.pos}
            rotation={[isHov ? -0.06 : 0, 0, slot.rotZ]}
            scale={isHov ? 1.06 : 1}
            onClick={(e) => {
              e.stopPropagation();
              onSelectTrack(domain.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredKey(domain.id);
            }}
            onPointerOut={() => setHoveredKey(null)}
          >
            <mesh position={[0, -0.1, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.22, 2.9]} />
              <meshBasicMaterial map={trackTextures[idx]} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}

      {/* CH4: Bridge Timeline Milestone Plaques */}
      {bridgeTextures.map((tex, idx) => {
        const ly = 82.0 + idx * 5.4;
        const side = idx % 2 === 0 ? -1 : 1;
        return (
          <mesh
            key={idx}
            position={[side * 2.55, ly, -0.65]}
            rotation={[Math.PI / 2, side * -0.45, 0]}
          >
            <planeGeometry args={[1.6, 0.68]} />
            <meshBasicMaterial map={tex} side={THREE.DoubleSide} />
          </mesh>
        );
      })}

      {/* CH5: 5-Tier Glowing Red Pagoda Tower Tracks, Prizes & Sponsors */}
      {towerTextures.map((tex, tier) => {
        const w = 9.2 - tier * 1.15;
        const tz = -1.2 + tier * 3.8 + 1.6;
        const cx = 7.2;
        const cy = 128.0;
        const half = w * 0.5 + 0.06;
        return (
          <group key={tier} position={[cx, cy, tz]}>
            <mesh position={[-half, 0, 0]} rotation={[Math.PI / 2, -Math.PI / 2, 0]}>
              <planeGeometry args={[w * 0.72, 1.55]} />
              <meshBasicMaterial map={tex} />
            </mesh>
            <mesh position={[0, -half, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[w * 0.72, 1.55]} />
              <meshBasicMaterial map={tex} />
            </mesh>
          </group>
        );
      })}

      {/* CH6: Energy Portal Crest & Clickable 3D Register */}
      <group position={[0, 158.0, 15.2]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <planeGeometry args={[5.4, 2.0]} />
          <meshBasicMaterial map={heroSignTex} />
        </mesh>
      </group>
      <group
        position={[0, 156.5, 11.4]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={hoveredKey === 'portal-reg' ? 1.08 : 1}
        onClick={(e) => {
          e.stopPropagation();
          onOpenRegister();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredKey('portal-reg');
        }}
        onPointerOut={() => setHoveredKey(null)}
      >
        <mesh>
          <boxGeometry args={[3.4, 1.05, 0.16]} />
          <meshStandardMaterial color="#160306" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, -0.09]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.28, 0.96]} />
          <meshBasicMaterial map={regBtnTex} />
        </mesh>
      </group>
    </group>
  );
};

const BridgeLanternBeacons: React.FC = () => {
  const lightsRef = useRef<(THREE.PointLight | null)[]>([]);

  useFrame(() => {
    const prog = scrollWorldState.smoothProgress;
    const ch4 = Math.min(Math.max((prog - 0.48) / 0.17, 0), 1);
    lightsRef.current.forEach((l, i) => {
      if (!l) return;
      const threshold = i / 5;
      const lit = ch4 >= threshold ? 1 : 0.12;
      l.intensity += (lit * 10 - l.intensity) * 0.1;
    });
  });

  return (
    <group>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ly = 82.0 + i * 5.4;
        return (
          <pointLight
            key={i}
            ref={(el) => {
              lightsRef.current[i] = el;
            }}
            position={[0, ly, -0.5]}
            color={i % 2 === 0 ? '#FF2A3B' : '#B80F1E'}
            intensity={1.5}
            distance={12}
            decay={2}
          />
        );
      })}
    </group>
  );
};

const ProgressiveChapters: React.FC = () => {
  const [loadedDepth, setLoadedDepth] = useState(1);

  useFrame(() => {
    const p = scrollWorldState.progress;
    if (p > 0.12 && loadedDepth < 2) setLoadedDepth(2);
    if (p > 0.35 && loadedDepth < 3) setLoadedDepth(3);
  });

  return (
    <>
      <ChapterGLB url={GENESIS_CONFIG.assets.chapters.skyline} />
      <ChapterGLB url={GENESIS_CONFIG.assets.chapters.ch1} />
      <ChapterGLB url={GENESIS_CONFIG.assets.chapters.ch2} />
      {loadedDepth >= 1 && (
        <Suspense fallback={null}>
          <ChapterGLB url={GENESIS_CONFIG.assets.chapters.ch3} />
          <ChapterGLB url={GENESIS_CONFIG.assets.chapters.ch4} />
        </Suspense>
      )}
      {loadedDepth >= 2 && (
        <Suspense fallback={null}>
          <ChapterGLB url={GENESIS_CONFIG.assets.chapters.ch5} />
          <ChapterGLB url={GENESIS_CONFIG.assets.chapters.ch6} />
        </Suspense>
      )}
    </>
  );
};

const WebPSequenceFallback: React.FC = () => {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const maxH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const prog = Math.min(Math.max(window.scrollY / maxH, 0), 1);
      const idx = Math.min(
        GENESIS_CONFIG.assets.sequenceCount - 1,
        Math.round(prog * (GENESIS_CONFIG.assets.sequenceCount - 1))
      );
      setFrameIdx(idx);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#040203]">
      <img
        src={GENESIS_CONFIG.assets.sequencePath(frameIdx)}
        alt="Genesis 1.0 3D world"
        className="w-full h-full object-cover"
      />
    </div>
  );
};

const AssetLoaderScreen: React.FC = () => {
  const { active, progress } = useProgress();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!active && progress >= 100) {
      const t = setTimeout(() => setDismissed(true), 250);
      return () => clearTimeout(t);
    }
  }, [active, progress]);

  if (dismissed) return null;

  return (
    <div
      aria-live="polite"
      className="fixed inset-0 z-[80] bg-[#040203] flex flex-col items-center justify-center px-6 transition-opacity duration-300"
      style={{
        opacity: !active && progress >= 100 ? 0 : 1,
        pointerEvents: !active && progress >= 100 ? 'none' : 'auto',
      }}
    >
      <div className="text-xs font-mono tracking-[0.25em] text-[#FF2A3B] mb-3">
        創世プロトコル
      </div>
      <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#FFF2F3] mb-6">
        GENESIS <span className="text-[#FF2A3B]">1.0</span>
      </div>
      <div className="w-56 h-[2px] bg-[#5C060E]/50 overflow-hidden mb-2">
        <div
          className="h-full bg-[#FF2A3B] transition-all duration-150"
          style={{ width: `${Math.round(progress)}%` }}
        />
      </div>
      <div className="text-[11px] font-mono text-[#FFF2F3]/70">{Math.round(progress)}%</div>
    </div>
  );
};

export const GenesisBlenderWorld: React.FC<GenesisBlenderWorldProps> = ({
  onSelectTrack,
  onOpenRegister,
}) => {
  const [reducedMotion, setReducedMotion] = useState(false);
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (reducedMotion) {
    return <WebPSequenceFallback />;
  }

  return (
    <WebGLErrorBoundary fallback={<WebPSequenceFallback />}>
      <AssetLoaderScreen />
      <div className="fixed inset-0 z-0 pointer-events-auto">
        <Canvas
          frameloop="never"
          dpr={isMobile ? [1, 1.25] : [1, 1.5]}
          camera={{ fov: isMobile ? 54 : 40, near: 0.2, far: 450, position: [0, -11.5, 2.8] }}
          gl={{
            antialias: !isMobile,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.72,
            powerPreference: 'high-performance',
          }}
        >
          <color attach="background" args={[GENESIS_CONFIG.palette.black]} />
          <fogExp2 attach="fog" args={['#080204', 0.018]} />

          <ambientLight color="#3D070F" intensity={0.28} />
          <directionalLight position={[12, -20, 28]} color="#FF2A3B" intensity={0.75} />
          <directionalLight position={[-14, 40, 24]} color="#B80F1E" intensity={0.45} />

          <Suspense fallback={null}>
            <ProgressiveChapters />
            <BlenderCameraController isMobile={isMobile} />
          </Suspense>

          <WorldDiegeticSignage onSelectTrack={onSelectTrack} onOpenRegister={onOpenRegister} />
          <AnimatedShrineRunes />
          <CrimsonSakuraPetals3D isMobile={isMobile} />
          <BridgeLanternBeacons />

          <Sparkles
            count={isMobile ? 80 : 200}
            scale={[28, 170, 22]}
            position={[0, 75, 4]}
            size={isMobile ? 2.0 : 2.5}
            speed={0.32}
            opacity={0.55}
            color="#FF2A3B"
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};
