import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface RedMoonSceneProps {
  className?: string;
}

/**
 * Genuine Three.js 3D atmospheric environment for the Hero & Opening Sequence.
 * Renders a drifting 3D crimson ember field, subtle geometric torii-portal rings,
 * and scroll-linked camera depth without blocking main-thread scrolling.
 */
export const RedMoonScene: React.FC<RedMoonSceneProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07060a, 0.045);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0, 14);

    // Subtle 3D portal rings around the crimson focal axis
    const ringGroup = new THREE.Group();
    const ringMatOuter = new THREE.MeshBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.24,
      wireframe: false,
    });
    const ringGeo1 = new THREE.TorusGeometry(4.4, 0.018, 8, isMobile ? 48 : 96);
    const ring1 = new THREE.Mesh(ringGeo1, ringMatOuter);
    ring1.position.set(isMobile ? 0 : 2.3, isMobile ? -0.4 : 0.3, -2.5);

    const ringMatInner = new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0.14,
    });
    const ringGeo2 = new THREE.TorusGeometry(3.2, 0.012, 8, isMobile ? 48 : 84);
    const ring2 = new THREE.Mesh(ringGeo2, ringMatInner);
    ring2.position.copy(ring1.position);
    ring2.rotation.x = 0.28;

    ringGroup.add(ring1, ring2);
    scene.add(ringGroup);

    // 3D Floating Ember / Mist Particles
    const particleCount = isMobile ? 140 : 320;
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16;
      speeds[i] = 0.15 + Math.random() * 0.45;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xf43f5e,
      size: isMobile ? 0.07 : 0.085,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      pointerX = (e.clientX / window.innerWidth - 0.5) * 1.1;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 0.7;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let scrollProgress = 0;
    const onScroll = () => {
      const maxH = Math.max(window.innerHeight * 1.5, 1);
      scrollProgress = Math.min(window.scrollY / maxH, 1);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
      return () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
        ringGeo1.dispose();
        ringGeo2.dispose();
        ringMatOuter.dispose();
        ringMatInner.dispose();
        pGeo.dispose();
        pMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Scroll-driven 3D camera push & subtle drift
      const targetCamZ = 14 - scrollProgress * 4.5;
      const targetCamY = -scrollProgress * 1.6 - pointerY * 0.6;
      const targetCamX = pointerX * 0.85;

      camera.position.z += (targetCamZ - camera.position.z) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.lookAt(0, -scrollProgress * 0.8, 0);

      ring1.rotation.z = elapsed * 0.06;
      ring1.rotation.y = Math.sin(elapsed * 0.25) * 0.14;
      ring2.rotation.z = -elapsed * 0.09;
      ring2.rotation.x = 0.28 + Math.cos(elapsed * 0.22) * 0.1;

      const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let y = posAttr.getY(i) + speeds[i] * dt * 0.55;
        if (y > 8) y = -8;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      particles.rotation.y = elapsed * 0.025;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      ringGeo1.dispose();
      ringGeo2.dispose();
      ringMatOuter.dispose();
      ringMatInner.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} aria-hidden="true" className={`pointer-events-none ${className}`} />;
};
