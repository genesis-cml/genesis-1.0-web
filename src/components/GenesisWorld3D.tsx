import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface GenesisWorld3DProps {
  theme: 'dark' | 'light';
  className?: string;
}

/**
 * Interactive 3D WebGL Scene synced to page scroll, pointer tilt, and click shockwaves.
 * Dark Mode: #080B12 Black + #36E6DF Aqua + #315BFF Ultramarine + #7C3AED Violet.
 * Light Mode: Soft Mist Slate (#E3EBF5) + #315BFF Ultramarine + #0B9E98 Deep Aqua.
 */
export const GenesisWorld3D: React.FC<GenesisWorld3DProps> = ({ theme, className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneHooksRef = useRef<{ applyTheme: (t: 'dark' | 'light') => void } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x080b12, 0.02);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 220);
    camera.position.set(0, 1.8, prefersReducedMotion ? 22 : 32);

    // Radial alpha mask for floating photo planes
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = 256;
    maskCanvas.height = 256;
    const mCtx = maskCanvas.getContext('2d');
    if (mCtx) {
      const grad = mCtx.createRadialGradient(128, 128, 28, 128, 128, 126);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.58, '#c8c8c8');
      grad.addColorStop(1, '#000000');
      mCtx.fillStyle = grad;
      mCtx.fillRect(0, 0, 256, 256);
    }
    const radialAlphaMap = new THREE.CanvasTexture(maskCanvas);
    const texLoader = new THREE.TextureLoader();

    const ambient = new THREE.AmbientLight(0x315bff, 0.7);
    scene.add(ambient);

    const aquaLight = new THREE.PointLight(0x36e6df, 22, 70, 1.4);
    aquaLight.position.set(4, 6, 12);
    scene.add(aquaLight);

    const blueLight = new THREE.PointLight(0x315bff, 22, 70, 1.4);
    blueLight.position.set(-5, 3, 6);
    scene.add(blueLight);

    // 1. INTERACTIVE 3D SCROLL CORE (Travels & morphs with camera + reacts to pointer + click pulse!)
    const coreGroup = new THREE.Group();
    const coreGeo = new THREE.IcosahedronGeometry(2.15, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x36e6df,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);

    const innerGeo = new THREE.OctahedronGeometry(1.15, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x315bff,
      emissive: 0x315bff,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 0.78,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);

    const ringGeo1 = new THREE.TorusGeometry(3.2, 0.035, 12, isMobile ? 48 : 84);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x36e6df,
      transparent: true,
      opacity: 0.55,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);

    const ringGeo2 = new THREE.TorusGeometry(3.9, 0.028, 12, isMobile ? 48 : 84);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x7c3aed,
      transparent: true,
      opacity: 0.45,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = Math.PI / 3;

    coreGroup.add(coreMesh, innerMesh, ring1, ring2);
    scene.add(coreGroup);

    // 2. Floor + Perspective Grid
    const floorGeo = new THREE.PlaneGeometry(180, 220);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x05070c,
      roughness: 0.5,
      metalness: 0.6,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -3.5, -35);
    scene.add(floor);

    const grid = new THREE.GridHelper(160, 44, 0x36e6df, 0x315bff);
    grid.position.set(0, -3.48, -35);
    const gridMat = grid.material as THREE.LineBasicMaterial;
    gridMat.transparent = true;
    gridMat.opacity = 0.22;
    scene.add(grid);

    // 3. 3D Torii Gate Corridor (Midnight + Aqua/Ultramarine Light Strips)
    const toriiGeometries: THREE.BufferGeometry[] = [];
    const pillarGeo = new THREE.BoxGeometry(0.46, 10.6, 0.46);
    const topBeamGeo = new THREE.BoxGeometry(11.4, 0.56, 0.66);
    const subBeamGeo = new THREE.BoxGeometry(9.2, 0.34, 0.42);
    const stripGeo = new THREE.BoxGeometry(8.4, 0.08, 0.48);
    toriiGeometries.push(pillarGeo, topBeamGeo, subBeamGeo, stripGeo);

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x0c1326,
      roughness: 0.4,
      metalness: 0.5,
      transparent: true,
      opacity: 1,
    });
    const stripMat = new THREE.MeshBasicMaterial({
      color: 0x36e6df,
      transparent: true,
      opacity: 0.65,
    });

    const toriiZPositions = [8, -10, -28, -46, -64];
    toriiZPositions.forEach((zPos, i) => {
      const gate = new THREE.Group();
      const leftP = new THREE.Mesh(pillarGeo, pillarMat);
      leftP.position.set(-4.2, 1.5, 0);
      const rightP = new THREE.Mesh(pillarGeo, pillarMat);
      rightP.position.set(4.2, 1.5, 0);
      const topB = new THREE.Mesh(topBeamGeo, pillarMat);
      topB.position.set(0, 6.7, 0);
      const subB = new THREE.Mesh(subBeamGeo, pillarMat);
      subB.position.set(0, 5.2, 0);
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.position.set(0, 5.02, 0);

      gate.add(leftP, rightP, topB, subB, strip);
      gate.position.set(0, 0, zPos);
      gate.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.014;
      scene.add(gate);
    });

    // 4. Floating 3D Pexels Photo Portals
    const envSpecs = [
      {
        src: isMobile
          ? '/assets/environments/pexels_tokyo_neon_rain-mobile.webp'
          : '/assets/environments/pexels_tokyo_neon_rain.webp',
        pos: [isMobile ? 0 : 7.8, 1.5, 3] as const,
        scale: [14, 10] as const,
        rotY: -0.28,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_fushimi_inari_night-mobile.webp'
          : '/assets/environments/pexels_fushimi_inari_night.webp',
        pos: [isMobile ? -2 : -8.5, 2.2, -14] as const,
        scale: [14, 10] as const,
        rotY: 0.32,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_sakura_lantern_night-mobile.webp'
          : '/assets/environments/pexels_sakura_lantern_night.webp',
        pos: [isMobile ? 2 : 8.5, 1.8, -32] as const,
        scale: [11, 14] as const,
        rotY: -0.32,
      },
      {
        src: isMobile
          ? '/assets/environments/pexels_azumino_mist-mobile.webp'
          : '/assets/environments/pexels_azumino_mist.webp',
        pos: [isMobile ? -2 : -8.2, 1.8, -50] as const,
        scale: [15, 10] as const,
        rotY: 0.3,
      },
      {
        src: isMobile
          ? '/assets/textures/pexels_crimson_clouds-mobile.webp'
          : '/assets/textures/pexels_crimson_clouds.webp',
        pos: [isMobile ? 1 : 7.5, 1.6, -68] as const,
        scale: [15, 10] as const,
        rotY: -0.25,
      },
    ];

    const photoPlaneGeo = new THREE.PlaneGeometry(1, 1);
    const photoTextures: THREE.Texture[] = [radialAlphaMap];
    const photoMaterials: THREE.MeshBasicMaterial[] = [];

    envSpecs.forEach((spec) => {
      const tex = texLoader.load(spec.src);
      tex.colorSpace = THREE.SRGBColorSpace;
      photoTextures.push(tex);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0x7cb8ff,
        alphaMap: radialAlphaMap,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      photoMaterials.push(mat);
      const mesh = new THREE.Mesh(photoPlaneGeo, mat);
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      mesh.scale.set(spec.scale[0], spec.scale[1], 1);
      mesh.rotation.y = spec.rotY;
      scene.add(mesh);
    });

    // 5. Aqua -> Blue -> Violet 3D Particles
    const pCount = isMobile ? 240 : 540;
    const pPos = new Float32Array(pCount * 3);
    const pCols = new Float32Array(pCount * 3);
    const pSpeed = new Float32Array(pCount);
    const palette = [new THREE.Color(0x36e6df), new THREE.Color(0x315bff), new THREE.Color(0x7c3aed)];

    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 34;
      pPos[i * 3 + 1] = -3 + Math.random() * 18;
      pPos[i * 3 + 2] = 26 - Math.random() * 115;
      pSpeed[i] = 0.28 + Math.random() * 0.65;
      const c = palette[i % palette.length];
      pCols[i * 3] = c.r;
      pCols[i * 3 + 1] = c.g;
      pCols[i * 3 + 2] = c.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
    const pMat = new THREE.PointsMaterial({
      size: isMobile ? 0.12 : 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const applyTheme = (mode: 'dark' | 'light') => {
      if (mode === 'light') {
        renderer.setClearColor(0xe3ebf5, 1);
        fog.color.setHex(0xe3ebf5);
        floorMat.color.setHex(0xd7e2f0);
        gridMat.color.setHex(0x315bff);
        gridMat.opacity = 0.16;
        pillarMat.color.setHex(0xb8cbe6);
        pillarMat.opacity = 0.45;
        stripMat.color.setHex(0x315bff);
        stripMat.opacity = 0.35;
        coreMat.color.setHex(0x315bff);
        coreMat.opacity = 0.36;
        innerMat.color.setHex(0x0ea5a0);
        innerMat.emissive.setHex(0x315bff);
        innerMat.opacity = 0.65;
        ringMat1.color.setHex(0x0ea5a0);
        ringMat2.color.setHex(0x315bff);
        pMat.opacity = 0.65;
        photoMaterials.forEach((m) => {
          m.color.setHex(0x88aee6);
          m.opacity = 0.2;
        });
      } else {
        renderer.setClearColor(0x080b12, 1);
        fog.color.setHex(0x080b12);
        floorMat.color.setHex(0x05070c);
        gridMat.color.setHex(0x315bff);
        gridMat.opacity = 0.22;
        pillarMat.color.setHex(0x0c1326);
        pillarMat.opacity = 1;
        stripMat.color.setHex(0x36e6df);
        stripMat.opacity = 0.65;
        coreMat.color.setHex(0x36e6df);
        coreMat.opacity = 0.45;
        innerMat.color.setHex(0x315bff);
        innerMat.emissive.setHex(0x315bff);
        innerMat.opacity = 0.78;
        ringMat1.color.setHex(0x36e6df);
        ringMat2.color.setHex(0x7c3aed);
        pMat.opacity = 0.85;
        photoMaterials.forEach((m) => {
          m.color.setHex(0x7cb8ff);
          m.opacity = 0.42;
        });
      }
    };

    sceneHooksRef.current = { applyTheme };
    applyTheme(theme);

    let targetScroll = 0;
    let smoothScroll = 0;
    let lastScroll = 0;
    let scrollVelocity = 0;
    let pointerX = 0;
    let pointerY = 0;
    let clickPulse = 0;
    let entryProgress = prefersReducedMotion ? 1 : 0;

    const updateScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      targetScroll = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onPointerDown = () => {
      clickPulse = 1;
    };
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (prefersReducedMotion) {
      coreGroup.position.set(isMobile ? 0 : 4.2, 1.4, 9);
      renderer.render(scene, camera);
    }

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        smoothScroll += (targetScroll - smoothScroll) * 0.08;
        scrollVelocity = (smoothScroll - lastScroll) * 60;
        lastScroll = smoothScroll;
        clickPulse *= 0.92;
        entryProgress += (1 - entryProgress) * 0.04;

        const baseZ = 32 - entryProgress * 10;
        const camZ = baseZ - smoothScroll * 88;
        const camX = Math.sin(smoothScroll * Math.PI * 2) * 1.2 + pointerX * 1.45;
        const camY = 1.6 + Math.sin(elapsed * 0.45) * 0.14 - pointerY * 0.65;

        camera.position.set(camX, camY, camZ);
        camera.lookAt(pointerX * 0.95, 1.35 - pointerY * 0.45, camZ - 26);

        // Keep Interactive 3D Core travelling ahead of the camera and reacting to scroll + pointer + click!
        const lateralShift = isMobile ? 0 : Math.cos(smoothScroll * Math.PI * 2) * 4.4;
        coreGroup.position.set(
          camX * 0.6 + lateralShift,
          1.4 + Math.sin(smoothScroll * Math.PI * 3) * 0.9,
          camZ - 14.5
        );
        const pulseScale = 1 + clickPulse * 0.35 + Math.min(Math.abs(scrollVelocity) * 0.25, 0.25);
        coreGroup.scale.setScalar(pulseScale);

        coreMesh.rotation.y = elapsed * 0.35 + smoothScroll * Math.PI * 4 + pointerX * 1.2;
        coreMesh.rotation.x = elapsed * 0.22 + pointerY * 1.1;
        innerMesh.rotation.y = -elapsed * 0.6 - smoothScroll * Math.PI * 5;
        innerMesh.rotation.z = elapsed * 0.4;
        ring1.rotation.x = elapsed * 0.45 + smoothScroll * 3;
        ring1.rotation.y = pointerX * 1.4;
        ring2.rotation.y = -elapsed * 0.55 - pointerY * 1.4;

        aquaLight.position.set(camX + 4, 5, camZ - 10);
        blueLight.position.set(camX - 4, 2, camZ - 12);

        const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pCount; i++) {
          let y = attr.getY(i) + pSpeed[i] * dt * (0.7 + Math.abs(scrollVelocity) * 1.8);
          if (y > 15) y = -3;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      sceneHooksRef.current = null;
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);

      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      photoPlaneGeo.dispose();
      pGeo.dispose();
      pMat.dispose();
      pillarMat.dispose();
      stripMat.dispose();
      toriiGeometries.forEach((g) => g.dispose());
      photoMaterials.forEach((m) => m.dispose());
      photoTextures.forEach((t) => t.dispose());
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    sceneHooksRef.current?.applyTheme(theme);
  }, [theme]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none ${className}`}
    />
  );
};
