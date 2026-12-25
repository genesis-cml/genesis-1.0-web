import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, MeshReflectorMaterial, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { CHARACTERS, DOMAINS } from '../../data/genesisData';
import {
  createDomainSignTexture,
  createGenesisSignTextures,
  createInfoBoardTexture,
  createNorenTexture,
  createPosterOverlayTexture,
} from './signTexture';
import { usePBRSet } from './StreetTextures';

const LANTERN_URL = '/world/models/Lantern_01/Lantern_01_1k.gltf';
useGLTF.preload(LANTERN_URL);

const DOMAIN_ACCENTS = ['#818cf8', '#60a5fa', '#c084fc', '#f472b6', '#a78bfa'];

interface FocusTarget {
  id: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

class SceneErrorBoundary extends Component<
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

/** Real CC0 Poly Haven Lantern_01 glTF model hanging from eave */
const RealLanternModel: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const { scene } = useGLTF(LANTERN_URL);
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).castShadow = true;
      }
    });
    return c;
  }, [scene]);

  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.42, 8]} />
        <meshStandardMaterial color="#1a1c22" metalness={0.85} roughness={0.4} />
      </mesh>
      <primitive object={cloned} scale={0.95} position={[0, -0.14, 0]} />
      <mesh position={[0, 0.02, 0]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshBasicMaterial color="#ffe0a3" />
      </mesh>
    </group>
  );
};

/** Traditional glowing Japanese paper Chōchin lantern */
const ChochinLantern: React.FC<{ position: [number, number, number]; color?: string }> = ({
  position,
  color = '#ff8c42',
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.1 + position[0] * 2) * 0.04;
    }
  });
  return (
    <group ref={ref} position={position}>
      {/* Hanging wire */}
      <mesh position={[0, 0.26, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.22, 6]} />
        <meshStandardMaterial color="#1b1b1e" />
      </mesh>
      {/* Glowing paper body */}
      <mesh scale={[1, 1.35, 1]}>
        <sphereGeometry args={[0.17, 16, 12]} />
        <meshStandardMaterial
          color="#fff1dc"
          emissive={color}
          emissiveIntensity={1.6}
          roughness={0.75}
        />
      </mesh>
      {/* Top & bottom dark wooden rims */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.095, 0.11, 0.04, 14]} />
        <meshStandardMaterial color="#161412" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[0.105, 0.095, 0.04, 14]} />
        <meshStandardMaterial color="#161412" roughness={0.7} />
      </mesh>
    </group>
  );
};

/** Hanging fabric Noren curtain panel */
const NorenPanel: React.FC<{
  position: [number, number, number];
  kanji: string;
  bgHex: string;
}> = ({ position, kanji, bgHex }) => {
  const tex = useMemo(() => createNorenTexture(kanji, bgHex), [kanji, bgHex]);
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => () => tex.dispose(), [tex]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 1.4 + position[0] * 3) * 0.055;
    }
  });

  return (
    <group position={position}>
      <mesh ref={ref} position={[0, -0.38, 0]} castShadow>
        <boxGeometry args={[0.56, 0.78, 0.015]} />
        <meshStandardMaterial map={tex} roughness={0.92} metalness={0.0} />
      </mesh>
    </group>
  );
};

/** Main Storefront Fascia Sign (GENESIS 1.0) */
const MainFasciaSign: React.FC<{
  position: [number, number, number];
  onFocus: () => void;
}> = ({ position, onFocus }) => {
  const [hovered, setHovered] = useState(false);
  const tex = useMemo(() => createGenesisSignTextures(), []);
  const metalPBR = usePBRSet('metal', 2, 1);

  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
  }, [hovered]);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onFocus();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Heavy Steel Casing */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[4.4, 1.48, 0.24]} />
        <meshStandardMaterial
          map={metalPBR.map}
          normalMap={metalPBR.normalMap}
          color="#1e2230"
          metalness={0.8}
          roughness={0.44}
        />
      </mesh>
      {/* Front Illuminated Sign Face */}
      <mesh position={[0, 0, 0.125]}>
        <planeGeometry args={[4.2, 1.32]} />
        <meshStandardMaterial
          map={tex.map}
          emissiveMap={tex.emissiveMap}
          emissive="#c4b5fd"
          emissiveIntensity={hovered ? 1.85 : 1.45}
          roughness={0.2}
        />
      </mesh>
      {/* Glossy Rain-Wet Acrylic Glass Sheet */}
      <mesh position={[0, 0, 0.135]}>
        <planeGeometry args={[4.22, 1.34]} />
        <meshPhysicalMaterial
          transparent
          opacity={0.14}
          roughness={0.08}
          clearcoat={1}
          depthWrite={false}
        />
      </mesh>
      <pointLight position={[0, -0.35, 1.4]} color="#8b5cf6" intensity={10} distance={10} decay={2} />
    </group>
  );
};

/** Vertical Hanging Domain Signboard (Japanese Street Kanban) */
const DomainKanban: React.FC<{
  position: [number, number, number];
  index: string;
  title: string;
  jpTitle: string;
  accent: string;
  onFocus: () => void;
}> = ({ position, index, title, jpTitle, accent, onFocus }) => {
  const [hovered, setHovered] = useState(false);
  const tex = useMemo(
    () => createDomainSignTexture(index, title, jpTitle, accent),
    [index, title, jpTitle, accent]
  );

  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
  }, [hovered]);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onFocus();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Steel Mounting Bracket back to wall */}
      <mesh position={[0, 0.65, -0.22]} castShadow>
        <boxGeometry args={[0.06, 0.06, 0.44]} />
        <meshStandardMaterial color="#1f2330" metalness={0.85} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.65, -0.22]} castShadow>
        <boxGeometry args={[0.06, 0.06, 0.44]} />
        <meshStandardMaterial color="#1f2330" metalness={0.85} roughness={0.4} />
      </mesh>

      {/* Signbox Steel Frame */}
      <mesh castShadow>
        <boxGeometry args={[0.78, 1.56, 0.16]} />
        <meshStandardMaterial color="#191c26" metalness={0.82} roughness={0.42} />
      </mesh>

      {/* Front Backlit Face */}
      <mesh position={[0, 0, 0.085]}>
        <planeGeometry args={[0.72, 1.48]} />
        <meshStandardMaterial
          map={tex.map}
          emissiveMap={tex.emissiveMap}
          emissive={accent}
          emissiveIntensity={hovered ? 1.75 : 1.15}
          roughness={0.22}
        />
      </mesh>
      {/* Back Face */}
      <mesh position={[0, 0, -0.085]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.72, 1.48]} />
        <meshStandardMaterial
          map={tex.map}
          emissiveMap={tex.emissiveMap}
          emissive={accent}
          emissiveIntensity={hovered ? 1.6 : 1.0}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
};

/** Illuminated Anime Character Display Poster inside the Storefront Window */
const CharacterWindowPoster: React.FC<{
  position: [number, number, number];
  imgPath: string;
  name: string;
  role: string;
  jpName: string;
  onFocus: () => void;
}> = ({ position, imgPath, name, role, jpName, onFocus }) => {
  const tex = useTexture(imgPath);
  const labelTex = useMemo(() => createPosterOverlayTexture(name, role, jpName), [name, role, jpName]);
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
  }, [tex]);
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onFocus();
      }}
    >
      {/* Dark wooden poster frame */}
      <mesh castShadow>
        <boxGeometry args={[1.18, 1.92, 0.08]} />
        <meshStandardMaterial color="#1f1b18" roughness={0.6} />
      </mesh>
      {/* Warm backlit backing behind transparent anime character */}
      <mesh position={[0, 0.08, 0.044]}>
        <planeGeometry args={[1.08, 1.68]} />
        <meshStandardMaterial
          color="#262044"
          emissive="#4338ca"
          emissiveIntensity={0.45}
          roughness={0.5}
        />
      </mesh>
      {/* Anime Character Artwork */}
      <mesh position={[0, 0.14, 0.05]}>
        <planeGeometry args={[1.04, 1.56]} />
        <meshBasicMaterial map={tex} transparent />
      </mesh>
      {/* Crisp bottom nameplate */}
      <mesh position={[0, -0.7, 0.056]}>
        <planeGeometry args={[1.08, 0.34]} />
        <meshBasicMaterial map={labelTex} />
      </mesh>
      {/* Outer window glass sheen */}
      <mesh position={[0, 0, 0.068]}>
        <planeGeometry args={[1.12, 1.84]} />
        <meshPhysicalMaterial
          transparent
          opacity={0.14}
          roughness={0.08}
          clearcoat={1}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

/** Full Japanese Storefront Street Scene */
const StorefrontStreet: React.FC<{
  isMobile: boolean;
  onSelectTarget: (target: FocusTarget) => void;
}> = ({ isMobile, onSelectTarget }) => {
  const asphaltPBR = usePBRSet('asphalt', 6, 4);
  const woodPBR = usePBRSet('jp_wood', 4, 1.5);
  const stonePBR = usePBRSet('jp_stone', 6, 1.2);
  const concretePBR = usePBRSet('concrete', 3.5, 1.5);
  const shutterPBR = usePBRSet('shutter', 1.4, 1.0);
  const infoBoardTex = useMemo(() => createInfoBoardTexture(), []);

  useEffect(() => () => infoBoardTex.dispose(), [infoBoardTex]);

  return (
    <group>
      {/* Wet Rain-Slicked Asphalt Road with Real-Time Reflections */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[42, 24]} />
        <MeshReflectorMaterial
          mirror={isMobile ? 0.42 : 0.62}
          blur={isMobile ? [160, 60] : [300, 100]}
          resolution={isMobile ? 512 : 1024}
          mixBlur={0.9}
          mixStrength={isMobile ? 1.05 : 1.35}
          map={asphaltPBR.map}
          normalMap={asphaltPBR.normalMap}
          normalScale={new THREE.Vector2(0.7, 0.7)}
          roughnessMap={asphaltPBR.roughnessMap}
          color="#768099"
          roughness={0.44}
          metalness={0.22}
        />
      </mesh>

      {/* Long Stone Sidewalk in front of the Japanese Storefronts */}
      <mesh position={[0, 0.08, -2.5]} receiveShadow castShadow>
        <boxGeometry args={[28, 0.16, 3.2]} />
        <meshStandardMaterial
          map={stonePBR.map}
          normalMap={stonePBR.normalMap}
          roughnessMap={stonePBR.roughnessMap}
          color="#9aa0b0"
          roughness={0.56}
        />
      </mesh>
      {/* Stone Curb Edge */}
      <mesh position={[0, 0.085, -0.92]} receiveShadow castShadow>
        <boxGeometry args={[28, 0.17, 0.18]} />
        <meshStandardMaterial color="#4a5060" roughness={0.35} />
      </mesh>

      {/* =======================================================
          MAIN JAPANESE STOREFRONT ROW (z = -4.0)
          ======================================================= */}
      <group position={[0, 0, -4.0]}>
        {/* Ground-floor Aged Japanese Wooden Facade */}
        <mesh position={[0, 1.9, -1.6]} castShadow receiveShadow>
          <boxGeometry args={[22, 3.8, 3.2]} />
          <meshStandardMaterial
            map={woodPBR.map}
            normalMap={woodPBR.normalMap}
            roughnessMap={woodPBR.roughnessMap}
            color="#806553"
            roughness={0.72}
          />
        </mesh>

        {/* Stone Shrine Base Plinth */}
        <mesh position={[0, 0.36, 0.04]} receiveShadow>
          <boxGeometry args={[22.1, 0.56, 0.18]} />
          <meshStandardMaterial
            map={stonePBR.map}
            normalMap={stonePBR.normalMap}
            color="#878ea0"
            roughness={0.68}
          />
        </mesh>

        {/* Upper Floor Weathered Concrete Apartment Facade */}
        <mesh position={[0, 5.5, -1.75]} castShadow receiveShadow>
          <boxGeometry args={[22, 3.5, 3.0]} />
          <meshStandardMaterial
            map={concretePBR.map}
            normalMap={concretePBR.normalMap}
            roughnessMap={concretePBR.roughnessMap}
            color="#626b82"
            roughness={0.82}
          />
        </mesh>

        {/* Slanted Japanese Tiled Overhanging Rain Eave (Hisashi) */}
        <mesh position={[0, 3.35, 0.65]} rotation={[0.24, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[22.4, 0.14, 1.75]} />
          <meshStandardMaterial color="#21222c" roughness={0.55} metalness={0.35} />
        </mesh>

        {/* Warm Wooden Support Posts under the Eave */}
        {[-7.2, -3.2, 0.8, 4.8, 8.8].map((px) => (
          <mesh key={px} position={[px, 1.7, 0.16]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 3.4, 0.2]} />
            <meshStandardMaterial color="#3b2e26" roughness={0.68} />
          </mesh>
        ))}

        {/* Warm Glowing Main Storefront Shoji Doorway (Center-Left: x = -1.2) */}
        <group position={[-1.2, 1.38, 0.06]}>
          {/* Bright warm interior golden shoji glow */}
          <mesh position={[0, 0.1, 0]}>
            <planeGeometry args={[3.4, 2.35]} />
            <meshStandardMaterial
              color="#ffe5be"
              emissive="#ffb169"
              emissiveIntensity={1.25}
              roughness={0.65}
            />
          </mesh>
          {/* Traditional wooden kumiko sliding door lattice */}
          {[-1.1, -0.55, 0, 0.55, 1.1].map((lx) => (
            <mesh key={lx} position={[lx, 0.1, 0.02]}>
              <boxGeometry args={[0.045, 2.38, 0.04]} />
              <meshStandardMaterial color="#2d221c" roughness={0.75} />
            </mesh>
          ))}
          {[-0.6, 0, 0.6].map((ly) => (
            <mesh key={ly} position={[0, ly, 0.02]}>
              <boxGeometry args={[3.45, 0.045, 0.04]} />
              <meshStandardMaterial color="#2d221c" roughness={0.75} />
            </mesh>
          ))}
          <pointLight position={[0, 0.3, 1.3]} color="#ffbe7b" intensity={12} distance={11} decay={2} />
        </group>

        {/* Hanging Fabric Noren Curtains across the Doorway */}
        <NorenPanel position={[-2.4, 2.88, 0.42]} kanji="創" bgHex="#1f2c4e" />
        <NorenPanel position={[-1.8, 2.88, 0.42]} kanji="世" bgHex="#8b2c2a" />
        <NorenPanel position={[-1.2, 2.88, 0.42]} kanji="開" bgHex="#1f2c4e" />
        <NorenPanel position={[-0.6, 2.88, 0.42]} kanji="発" bgHex="#2b2152" />
        <NorenPanel position={[0.0, 2.88, 0.42]} kanji="場" bgHex="#1f2c4e" />

        {/* Row of Warm Glowing Chōchin Paper Lanterns under the Eave */}
        <ChochinLantern position={[-3.0, 2.75, 1.05]} color="#ff7f50" />
        <ChochinLantern position={[-0.4, 2.75, 1.05]} color="#ffaa55" />
        <ChochinLantern position={[2.2, 2.75, 1.05]} color="#ff7f50" />
        <ChochinLantern position={[5.8, 2.75, 1.05]} color="#ffaa55" />

        {/* Real CC0 Poly Haven Brass Lantern near corner entrance */}
        <Suspense fallback={null}>
          <RealLanternModel position={[-3.2, 2.45, 0.6]} />
        </Suspense>

        {/* Left Side: Rolled-Down Japanese Metal Shutter Shop Bay */}
        <mesh position={[-5.35, 1.48, 0.06]} receiveShadow>
          <planeGeometry args={[2.9, 2.65]} />
          <meshStandardMaterial
            map={shutterPBR.map}
            normalMap={shutterPBR.normalMap}
            roughnessMap={shutterPBR.roughnessMap}
            color="#6f788f"
            metalness={0.5}
            roughness={0.52}
          />
        </mesh>

        {/* MAIN GENESIS 1.0 STOREFRONT FASCIA SIGN */}
        <MainFasciaSign
          position={[-1.2, 4.35, 0.2]}
          onFocus={() =>
            onSelectTarget({
              id: 'hero-sign',
              camPos: [-1.2, 4.15, 1.8],
              lookAt: [-1.2, 4.35, -3.8],
            })
          }
        />

        {/* ALL 5 DOMAIN HANGING STREET SIGNBOARDS (KANBAN) */}
        {DOMAINS.map((domain, idx) => {
          const sx = -6.4 + idx * 3.15;
          const sy = 2.65;
          const sz = 1.45;
          return (
            <DomainKanban
              key={domain.id}
              position={[sx, sy, sz]}
              index={domain.index}
              title={domain.title}
              jpTitle={domain.jpTitle}
              accent={DOMAIN_ACCENTS[idx % DOMAIN_ACCENTS.length]}
              onFocus={() =>
                onSelectTarget({
                  id: domain.id,
                  camPos: [sx, 2.4, 1.4],
                  lookAt: [sx, sy, sz - 4.0],
                })
              }
            />
          );
        })}

        {/* ILLUMINATED ANIME CHARACTER POSTER DISPLAY WINDOWS (Right Storefront Bay) */}
        {CHARACTERS.slice(0, 3).map((char, idx) => {
          const cx = 2.1 + idx * 1.45;
          return (
            <Suspense key={char.id} fallback={null}>
              <CharacterWindowPoster
                position={[cx, 1.55, 0.14]}
                imgPath={char.imageDesktop}
                name={char.name}
                role={char.role}
                jpName={char.jpName}
                onFocus={() =>
                  onSelectTarget({
                    id: char.id,
                    camPos: [cx, 1.65, -0.5],
                    lookAt: [cx, 1.55, -3.85],
                  })
                }
              />
            </Suspense>
          );
        })}

        {/* Wooden Keijiban Notice Board with Confirmed Event Stats (36H, 05, $10,000, 2-4) */}
        <group
          position={[7.25, 1.72, 0.2]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectTarget({
              id: 'info-board',
              camPos: [7.25, 1.72, -0.2],
              lookAt: [7.25, 1.72, -3.8],
            });
          }}
        >
          {/* Wooden Frame */}
          <mesh castShadow>
            <boxGeometry args={[2.15, 1.5, 0.12]} />
            <meshStandardMaterial color="#3b2c22" roughness={0.78} />
          </mesh>
          {/* Printed Washi Event Info Sheet */}
          <mesh position={[0, 0, 0.068]}>
            <planeGeometry args={[1.98, 1.32]} />
            <meshStandardMaterial map={infoBoardTex} roughness={0.85} />
          </mesh>
          <pointLight position={[0, 0.85, 0.65]} color="#ffe5b4" intensity={4.5} distance={5} decay={2} />
        </group>

        {/* Upper Floor Lit Windows */}
        {[-5.5, -1.2, 3.0, 7.2].map((wx, i) => (
          <group key={wx} position={[wx, 5.45, -0.22]}>
            <mesh>
              <boxGeometry args={[2.1, 1.25, 0.12]} />
              <meshStandardMaterial color="#1f2330" metalness={0.65} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.068]}>
              <planeGeometry args={[1.92, 1.08]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#313f78' : '#3a2b5c'}
                emissive={i % 2 === 0 ? '#4f46e5' : '#9333ea'}
                emissiveIntensity={0.42}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Subtle Ambient Warm Street Lamp Pole on Left Sidewalk */}
      <group position={[-8.2, 0, -1.25]}>
        <mesh position={[0, 2.8, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.11, 5.6, 12]} />
          <meshStandardMaterial color="#232736" metalness={0.78} roughness={0.4} />
        </mesh>
        <mesh position={[0.45, 5.2, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshBasicMaterial color="#e0e7ff" />
        </mesh>
        <pointLight position={[0.45, 5.0, 0]} color="#93c5fd" intensity={14} distance={18} decay={2} />
      </group>
    </group>
  );
};

/** Smooth Scroll-Walk along the Storefront Street + Look-Around + Click-to-Focus */
const StreetCameraRig: React.FC<{
  isMobile: boolean;
  focusTarget: FocusTarget | null;
  scrollRef: React.MutableRefObject<number>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}> = ({ isMobile, focusTarget, scrollRef, pointerRef }) => {
  const { camera } = useThree();
  const smoothScroll = useRef(0);
  const currentPos = useRef(new THREE.Vector3(-1.4, 2.05, 5.4));
  const currentLook = useRef(new THREE.Vector3(-1.2, 2.4, -3.5));
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLook = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-5.0 * dt);
    smoothScroll.current += (scrollRef.current - smoothScroll.current) * k;

    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    if (focusTarget) {
      targetPos.set(
        focusTarget.camPos[0] + px * 0.25,
        focusTarget.camPos[1] - py * 0.12,
        focusTarget.camPos[2] + (isMobile ? 1.5 : 0)
      );
      targetLook.set(...focusTarget.lookAt);
    } else {
      // Smoothly pan along the whole Japanese storefront street from left (-4.8) to right (+6.8)
      const s = Math.min(Math.max(smoothScroll.current, 0), 1);
      const camX = -4.2 + s * 10.6 + px * (isMobile ? 0.3 : 0.7);
      const camZ = isMobile ? 7.8 : 5.4;
      const camY = 1.95 - py * 0.22;

      targetPos.set(camX, camY, camZ);
      targetLook.set(camX + 0.1 + px * 0.9, 2.35 - py * 0.45, -3.8);
    }

    currentPos.current.lerp(targetPos, k);
    currentLook.current.lerp(targetLook, k);
    camera.position.copy(currentPos.current);
    camera.lookAt(currentLook.current);
  });

  return null;
};

export const StreetCornerWorld: React.FC = () => {
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const scrollRef = useRef(0.24); // Start centered on the main GENESIS 1.0 shopfront!
  const pointerRef = useRef({ x: 0, y: 0 });
  const touchX = useRef<number | null>(null);

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (focusTarget) setFocusTarget(null);
      scrollRef.current = Math.min(Math.max(scrollRef.current + e.deltaY * 0.00055, 0), 1);
    };
    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) touchX.current = e.touches[0].clientX;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchX.current === null || e.touches.length !== 1) return;
      const dx = touchX.current - e.touches[0].clientX;
      touchX.current = e.touches[0].clientX;
      if (focusTarget && Math.abs(dx) > 6) setFocusTarget(null);
      scrollRef.current = Math.min(Math.max(scrollRef.current + dx * 0.0018, 0), 1);
    };
    const onTouchEnd = () => {
      touchX.current = null;
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [focusTarget]);

  const fallback = (
    <main
      style={{
        minHeight: '100svh',
        display: 'grid',
        placeItems: 'center',
        background: '#0d1024',
        color: '#f5f3ff',
        fontFamily: '"Space Grotesk", sans-serif',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ marginBottom: '0.5rem', opacity: 0.75 }}>創世プロトコル</div>
        <h1 style={{ fontSize: '3rem', margin: 0 }}>GENESIS 1.0</h1>
      </div>
    </main>
  );

  if (reducedMotion) return fallback;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100svh',
          background: '#0b0e1e',
          overflow: 'hidden',
          touchAction: 'none',
        }}
      >
        <Canvas
          shadows
          dpr={isMobile ? [1, 1.25] : [1, 1.75]}
          camera={{ fov: isMobile ? 54 : 44, near: 0.1, far: 120, position: [-1.4, 2.05, 5.4] }}
          gl={{
            antialias: !isMobile,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.22,
          }}
          onPointerMissed={() => setFocusTarget(null)}
        >
          <color attach="background" args={['#0d1126']} />
          <fog attach="fog" args={['#0f142b', 14, 38]} />

          <Suspense fallback={null}>
            <Environment files="/world/hdri/street_night_1k.hdr" environmentIntensity={0.85} />
          </Suspense>

          {/* Balanced readable night lighting: cool midnight sky + warm storefront interior */}
          <ambientLight color="#8da2e8" intensity={0.55} />
          <hemisphereLight args={['#7c93e8', '#332924', 0.65]} />
          <directionalLight
            position={[6, 12, 8]}
            color="#c7d2fe"
            intensity={1.35}
            castShadow
            shadow-mapSize-width={isMobile ? 1024 : 2048}
            shadow-mapSize-height={isMobile ? 1024 : 2048}
          />

          <Suspense fallback={null}>
            <StorefrontStreet isMobile={isMobile} onSelectTarget={(t) => setFocusTarget(t)} />
          </Suspense>

          <StreetCameraRig
            isMobile={isMobile}
            focusTarget={focusTarget}
            scrollRef={scrollRef}
            pointerRef={pointerRef}
          />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};
