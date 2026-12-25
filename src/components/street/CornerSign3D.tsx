import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createGenesisSignTextures } from './signTexture';
import { usePBRSet } from './StreetTextures';

interface CornerSign3DProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  onSelect: () => void;
  isFocused: boolean;
}

/**
 * Physical cantilevered steel & recessed-acrylic lightbox sign mounted to the corner building.
 * Real thickness, bolted brackets, conduit feed, glass front pane catching HDRI reflections,
 * subtle emissive bounce light, shadow casting, and click/hover interactivity.
 */
export const CornerSign3D: React.FC<CornerSign3DProps> = ({
  position,
  rotation = [0, 0, 0],
  onSelect,
  isFocused,
}) => {
  const [hovered, setHovered] = useState(false);
  const frontMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const backMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const edgeLightRef = useRef<THREE.PointLight>(null);

  const metalPBR = usePBRSet('metal', 1.2, 1.2);
  const signTex = useMemo(() => createGenesisSignTextures(), []);

  useEffect(() => {
    return () => {
      signTex.dispose();
    };
  }, [signTex]);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const targetIntensity = isFocused ? 2.35 : hovered ? 2.05 : 1.7 + Math.sin(t * 2.1) * 0.06;
    if (frontMatRef.current) {
      frontMatRef.current.emissiveIntensity +=
        (targetIntensity - frontMatRef.current.emissiveIntensity) * 0.08;
    }
    if (backMatRef.current) {
      backMatRef.current.emissiveIntensity +=
        (targetIntensity * 0.85 - backMatRef.current.emissiveIntensity) * 0.08;
    }
    if (edgeLightRef.current) {
      edgeLightRef.current.intensity = isFocused ? 9.5 : hovered ? 8.2 : 6.8;
    }
  });

  // Human-scale lightbox: 1.9m wide × 0.95m tall × 0.22m deep
  const W = 1.9;
  const H = 0.95;
  const D = 0.22;

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Heavy Steel Mounting Plate bolted to wall on left (-X) */}
      <mesh position={[-W / 2 - 0.56, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.82, 0.28]} />
        <meshStandardMaterial
          map={metalPBR.map}
          normalMap={metalPBR.normalMap}
          roughnessMap={metalPBR.roughnessMap}
          color="#242732"
          metalness={0.82}
          roughness={0.48}
        />
      </mesh>

      {/* Corner Wall Anchor Bolts */}
      {[-0.32, 0.32].map((by) =>
        [-0.08, 0.08].map((bz) => (
          <mesh key={`${by}-${bz}`} position={[-W / 2 - 0.52, by, bz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 0.04, 6]} />
            <meshStandardMaterial color="#4b5162" metalness={0.9} roughness={0.32} />
          </mesh>
        ))
      )}

      {/* Upper & Lower Steel Cantilever Arms */}
      {[-0.26, 0.26].map((ay) => (
        <mesh key={ay} position={[-W / 2 - 0.27, ay, 0]} castShadow>
          <boxGeometry args={[0.54, 0.065, 0.065]} />
          <meshStandardMaterial
            map={metalPBR.map}
            normalMap={metalPBR.normalMap}
            roughnessMap={metalPBR.roughnessMap}
            color="#20232e"
            metalness={0.85}
            roughness={0.44}
          />
        </mesh>
      ))}

      {/* Power Conduit Pipe Feeding Top of Sign */}
      <mesh position={[-W / 2 - 0.36, 0.42, 0.06]} rotation={[0, 0, -0.35]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.56, 10]} />
        <meshStandardMaterial color="#1f232d" metalness={0.8} roughness={0.45} />
      </mesh>

      {/* Main Steel Lightbox Casing */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial
          map={metalPBR.map}
          normalMap={metalPBR.normalMap}
          roughnessMap={metalPBR.roughnessMap}
          color="#1d202b"
          metalness={0.78}
          roughness={0.46}
        />
      </mesh>

      {/* Raised Perimeter Bevel Frame Trim (Top / Bottom / Left / Right) */}
      <mesh position={[0, H / 2 + 0.018, 0]} castShadow>
        <boxGeometry args={[W + 0.06, 0.036, D + 0.04]} />
        <meshStandardMaterial color="#171a24" metalness={0.86} roughness={0.38} />
      </mesh>
      <mesh position={[0, -H / 2 - 0.018, 0]} castShadow>
        <boxGeometry args={[W + 0.06, 0.036, D + 0.055]} />
        <meshStandardMaterial color="#171a24" metalness={0.86} roughness={0.38} />
      </mesh>
      <mesh position={[-W / 2 - 0.018, 0, 0]} castShadow>
        <boxGeometry args={[0.036, H + 0.04, D + 0.04]} />
        <meshStandardMaterial color="#171a24" metalness={0.86} roughness={0.38} />
      </mesh>
      <mesh position={[W / 2 + 0.018, 0, 0]} castShadow>
        <boxGeometry args={[0.036, H + 0.04, D + 0.04]} />
        <meshStandardMaterial color="#171a24" metalness={0.86} roughness={0.38} />
      </mesh>

      {/* Subtle Emissive Magenta/Indigo Top Edge Strip */}
      <mesh position={[0, H / 2 + 0.002, D / 2 + 0.018]}>
        <boxGeometry args={[W - 0.08, 0.012, 0.008]} />
        <meshBasicMaterial color={hovered || isFocused ? '#f0abfc' : '#a855f7'} />
      </mesh>

      {/* Recessed Illuminated Acrylic Front Face */}
      <mesh position={[0, 0, D / 2 + 0.002]}>
        <planeGeometry args={[W - 0.1, H - 0.1]} />
        <meshStandardMaterial
          ref={frontMatRef}
          map={signTex.map}
          emissiveMap={signTex.emissiveMap}
          emissive="#a5b4fc"
          emissiveIntensity={1.7}
          roughness={0.22}
          metalness={0.12}
          toneMapped={false}
        />
      </mesh>

      {/* Back Face */}
      <mesh position={[0, 0, -D / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W - 0.1, H - 0.1]} />
        <meshStandardMaterial
          ref={backMatRef}
          map={signTex.map}
          emissiveMap={signTex.emissiveMap}
          emissive="#818cf8"
          emissiveIntensity={1.45}
          roughness={0.24}
          metalness={0.1}
          toneMapped={false}
        />
      </mesh>

      {/* Clear Glossy Wet-Weather Acrylic Cover Glass catching HDRI reflections */}
      <mesh position={[0, 0, D / 2 + 0.014]}>
        <planeGeometry args={[W - 0.08, H - 0.08]} />
        <meshPhysicalMaterial
          color="#d8dcff"
          transparent
          opacity={0.12}
          roughness={0.08}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.06}
          reflectivity={0.95}
          depthWrite={false}
        />
      </mesh>

      {/* Local Sign Spill Light onto nearby wood slats, wall, and wet asphalt */}
      <pointLight
        ref={edgeLightRef}
        position={[0, -0.05, 0.9]}
        color="#8b5cf6"
        intensity={6.8}
        distance={9.5}
        decay={2}
      />
      <pointLight
        position={[0.6, 0.25, 0.65]}
        color="#d946ef"
        intensity={2.6}
        distance={6.0}
        decay={2}
      />
    </group>
  );
};
