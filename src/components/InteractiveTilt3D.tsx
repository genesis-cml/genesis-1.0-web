import React, { useRef } from 'react';

interface InteractiveTilt3DProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}

/**
 * High-performance 3D tilt wrapper mutating DOM transforms directly (no React re-renders per frame)
 * with Royal Blue -> Violet -> Magenta specular sheen on desktop.
 */
export const InteractiveTilt3D: React.FC<InteractiveTilt3DProps> = ({
  children,
  className = '',
  intensity = 10,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * intensity;
    const ry = (px - 0.5) * intensity;
    el.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(14px)`;
    if (glowRef.current) {
      glowRef.current.style.opacity = '0.28';
      glowRef.current.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, #ec4899 0%, #7c3aed 38%, #2563eb 62%, transparent 78%)`;
    }
  };

  const handleLeave = () => {
    if (ref.current) {
      ref.current.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0px)';
    }
    if (glowRef.current) {
      glowRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative transition-transform duration-200 ease-out ${className}`}
      style={{
        transformStyle: 'preserve-3d',
        transform: 'rotateX(0deg) rotateY(0deg) translateZ(0px)',
      }}
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-sm transition-opacity duration-300"
        style={{ opacity: 0 }}
      />
      {children}
    </div>
  );
};
