import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface EnvironmentMonolithsProps {
  theme: 'dark' | 'light';
  isMobile: boolean;
}

function createRadialMask() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 126);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.6, '#d0d0d0');
    grad.addColorStop(1, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

export const EnvironmentMonoliths: React.FC<EnvironmentMonolithsProps> = ({ theme, isMobile }) => {
  const isDark = theme === 'dark';
  const alphaMap = useMemo(() => createRadialMask(), []);

  const specs = useMemo(
    () => [
      {
        src: isMobile
          ? '/assets/environments/pexels_tokyo_neon_rain-mobile.webp'
          : '/assets/environments/pexels_tokyo_neon_rain.webp',
        pos: [isMobile ? 0 : 9.4, 2.0, -2] as [number, number, number],
        scale: [14, 9.6, 1] as [number, number, number],
        rotY: -0.34,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_fushimi_inari_night-mobile.webp'
          : '/assets/environments/pexels_fushimi_inari_night.webp',
        pos: [isMobile ? -2.2 : -9.6, 2.3, -22] as [number, number, number],
        scale: [14, 9.6, 1] as [number, number, number],
        rotY: 0.36,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_sakura_lantern_night-mobile.webp'
          : '/assets/environments/pexels_sakura_lantern_night.webp',
        pos: [isMobile ? 2.2 : 9.2, 2.0, -44] as [number, number, number],
        scale: [11, 13.5, 1] as [number, number, number],
        rotY: -0.34,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_azumino_mist-mobile.webp'
          : '/assets/environments/pexels_azumino_mist.webp',
        pos: [isMobile ? -2 : -9.4, 2.0, -68] as [number, number, number],
        scale: [15, 10, 1] as [number, number, number],
        rotY: 0.32,
      },
      {
        src: isMobile
          ? '/assets/textures/pexels_crimson_clouds-mobile.webp'
          : '/assets/textures/pexels_crimson_clouds.webp',
        pos: [isMobile ? 1 : 9.2, 2.1, -90] as [number, number, number],
        scale: [15, 10, 1] as [number, number, number],
        rotY: -0.28,
      },
    ],
    [isMobile]
  );

  const textures = useMemo(() => {
    const loader = new THREE.TextureLoader();
    return specs.map((s) => {
      const tex = loader.load(s.src);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }, [specs]);

  useEffect(() => {
    return () => {
      alphaMap.dispose();
      textures.forEach((t) => t.dispose());
    };
  }, [alphaMap, textures]);

  return (
    <group>
      {specs.map((spec, idx) => (
        <mesh key={spec.src} position={spec.pos} scale={spec.scale} rotation={[0, spec.rotY, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={textures[idx]}
            color={isDark ? '#b49bff' : '#9aa2ef'}
            alphaMap={alphaMap}
            transparent
            opacity={isDark ? 0.38 : 0.22}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};
