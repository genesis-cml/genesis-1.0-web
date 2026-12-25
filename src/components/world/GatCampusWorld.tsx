import React, { Component, Suspense, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { registerR3FAdvance, scrollWorldState } from '../../state/scrollStore';

useGLTF.preload('/world/gat_campus.glb');
useGLTF.preload('/world/gat_cam.glb');

interface GatCampusWorldProps {
  theme: 'night' | 'day';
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

const GatCampusScene: React.FC<{ theme: 'night' | 'day'; isMobile: boolean }> = ({
  theme,
  isMobile,
}) => {
  const { camera, advance } = useThree();
  const campus = useGLTF('/world/gat_campus.glb');
  const camRig = useGLTF('/world/gat_cam.glb');

  const isNight = theme === 'night';

  useEffect(() => {
    registerR3FAdvance(advance);
    return () => registerR3FAdvance(null);
  }, [advance]);

  useEffect(() => {
    campus.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!mat || !mat.name) return;
        if (mat.name.includes('LanternPaper')) {
          mat.emissiveIntensity = isNight ? 4.2 : 0.4;
        } else if (mat.name.includes('WindowGlass')) {
          mat.emissiveIntensity = isNight ? 1.15 : 0.05;
        } else if (mat.name.includes('SakuraBlossom')) {
          mat.emissiveIntensity = isNight ? 0.55 : 0.1;
        }
      }
    });
  }, [campus.scene, isNight]);

  const camMixer = useMemo(() => new THREE.AnimationMixer(camRig.scene), [camRig.scene]);
  const camAction = useMemo(() => {
    if (!camRig.animations.length) return null;
    const act = camMixer.clipAction(camRig.animations[0]);
    act.play();
    return act;
  }, [camRig.animations, camMixer]);

  const bakedCam = useMemo<THREE.Object3D | null>(() => {
    let found: THREE.Object3D | null = null;
    camRig.scene.traverse((o) => {
      if ((o as THREE.Camera).isCamera || o.name.includes('GAT_Cam')) {
        found = o;
      }
    });
    return found;
  }, [camRig.scene]);

  const camPos = useMemo(() => new THREE.Vector3(), []);
  const camQuat = useMemo(() => new THREE.Quaternion(), []);
  const parallaxEuler = useMemo(() => new THREE.Euler(), []);
  const parallaxQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    scrollWorldState.smoothProgress +=
      (scrollWorldState.progress - scrollWorldState.smoothProgress) * Math.min(1, dt * 7.5);

    const prog = Math.min(Math.max(scrollWorldState.smoothProgress, 0), 0.998);

    if (camAction && bakedCam) {
      const dur = camAction.getClip().duration || 12.5;
      camMixer.setTime(prog * dur);
      bakedCam.updateMatrixWorld(true);
      bakedCam.getWorldPosition(camPos);
      bakedCam.getWorldQuaternion(camQuat);

      const px = scrollWorldState.pointerX;
      const py = scrollWorldState.pointerY;
      parallaxEuler.set(-py * (isMobile ? 0.025 : 0.045), -px * (isMobile ? 0.035 : 0.065), 0, 'YXZ');
      parallaxQuat.setFromEuler(parallaxEuler);

      camera.position.copy(camPos);
      camera.quaternion.copy(camQuat).multiply(parallaxQuat);
    }
  });

  const lanternLights = useMemo(
    () => [
      [-6.1, -14, 2.8],
      [6.1, -14, 2.8],
      [-6.1, 0, 2.8],
      [6.1, 0, 2.8],
      [-6.1, 14, 2.8],
      [6.1, 14, 2.8],
      [-6.1, 28, 2.8],
      [6.1, 28, 2.8],
      [0, 51.8, 6.2],
    ] as [number, number, number][],
    []
  );

  return (
    <>
      <color attach="background" args={[isNight ? '#050814' : '#8CB8E8']} />
      <fogExp2 attach="fog" args={[isNight ? '#050814' : '#C6DDF5', isNight ? 0.012 : 0.0055]} />

      <ambientLight color={isNight ? '#1E294E' : '#FFFFFF'} intensity={isNight ? 0.48 : 0.95} />
      <hemisphereLight
        args={[isNight ? '#38BDF8' : '#E0F2FE', isNight ? '#0F172A' : '#475569', isNight ? 0.35 : 0.65]}
      />
      <directionalLight
        position={[30, -20, 46]}
        color={isNight ? '#7CA6FF' : '#FFF7E6'}
        intensity={isNight ? 0.85 : 2.7}
        castShadow
        shadow-mapSize-width={isMobile ? 1024 : 2048}
        shadow-mapSize-height={isMobile ? 1024 : 2048}
        shadow-camera-near={5}
        shadow-camera-far={160}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
      />

      {isNight &&
        lanternLights.map((pos, idx) => (
          <pointLight key={idx} position={pos} color="#FF9B42" intensity={18} distance={18} decay={2} />
        ))}

      <primitive object={campus.scene} />
      <primitive object={camRig.scene} visible={false} />

      {/* Drifting Sakura Petals / Lantern Embers */}
      <Sparkles
        count={isMobile ? 60 : 160}
        scale={[34, 78, 22]}
        position={[0, 14, 8]}
        size={2.4}
        speed={0.32}
        opacity={isNight ? 0.65 : 0.45}
        color={isNight ? '#F472B6' : '#F9A8D4'}
      />
    </>
  );
};

export const GatCampusWorld: React.FC<GatCampusWorldProps> = ({ theme }) => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <WebGLErrorBoundary
      fallback={
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0"
          style={{
            background:
              theme === 'night'
                ? 'linear-gradient(180deg, #050814 0%, #0D1736 100%)'
                : 'linear-gradient(180deg, #8CB8E8 0%, #E2EDF9 100%)',
          }}
        />
      }
    >
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        <Canvas
          frameloop="never"
          shadows="percentage"
          dpr={isMobile ? [1, 1.35] : [1, 1.75]}
          camera={{ fov: isMobile ? 54 : 38, near: 0.2, far: 350, position: [0, -30, 2.2] }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: theme === 'night' ? 1.0 : 1.05,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            <GatCampusScene theme={theme} isMobile={isMobile} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};
