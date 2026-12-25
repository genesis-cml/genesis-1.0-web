import React, { useEffect, useRef } from 'react';

interface SakuraMistCanvasProps {
  className?: string;
  density?: number;
  theme?: 'dark' | 'light';
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  alpha: number;
}

/**
 * Selective falling sakura-ember petals for atmospheric moments.
 * Automatically disables animation when prefers-reduced-motion is active.
 */
export const SakuraMistCanvas: React.FC<SakuraMistCanvasProps> = ({
  className = '',
  density = 22,
  theme = 'dark',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const count = isMobile ? Math.max(10, Math.floor(density * 0.55)) : density;

    let w = (canvas.width = canvas.offsetWidth || window.innerWidth);
    let h = (canvas.height = canvas.offsetHeight || window.innerHeight);

    const petals: Petal[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: -0.35 + Math.random() * 0.7,
      vy: 0.45 + Math.random() * 0.8,
      size: 3.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.03,
      alpha: 0.25 + Math.random() * 0.45,
    }));

    const onResize = () => {
      if (!canvas) return;
      w = canvas.width = canvas.offsetWidth || window.innerWidth;
      h = canvas.height = canvas.offsetHeight || window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const draw = () => {
      rafId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, w, h);

      for (const p of petals) {
        p.x += p.vx + Math.sin(p.y * 0.012) * 0.35;
        p.y += p.vy;
        p.rot += p.vRot;

        if (p.y > h + 20) {
          p.y = -20;
          p.x = Math.random() * w;
        }
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle =
          theme === 'light'
            ? '#7c3aed'
            : p.rot > 0
              ? '#d946ef'
              : '#6366f1';
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.8, -p.size * 0.4, p.size * 0.7, p.size * 0.7, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.7, p.size * 0.7, -p.size * 0.8, -p.size * 0.4, 0, -p.size);
        ctx.fill();
        ctx.restore();
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [density, theme]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${className}`} />;
};
