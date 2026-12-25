import { useEffect, useRef } from 'react';

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  swayPhase: number;
  swaySpeed: number;
  color: string;
  alpha: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

const PETAL_COLORS = [
  '#D63628', // vermilion
  '#D96B27', // burnt orange
  '#FAF4E8', // cream
  '#F4A933', // gold
];

/**
 * Lightweight 2D canvas rendering drifting ink-outlined petals and subtle water ripples.
 * Automatically disables motion when `prefers-reduced-motion: reduce` is active.
 */
export function WatercolourCanvasEffects() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTime = performance.now();
    let isHidden = document.hidden;

    const isMobile = window.innerWidth < 768;
    const petalCount = isMobile ? 7 : 24;
    const rippleCount = isMobile ? 1 : 5;

    const createPetal = (randomY: boolean): Petal => ({
      x: Math.random() * Math.max(width, 320),
      y: randomY ? Math.random() * Math.max(height, 480) : -24,
      vx: -10 - Math.random() * 14,
      vy: 18 + Math.random() * 24,
      size: 4 + Math.random() * 5,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.4,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.2 + Math.random() * 1.2,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      alpha: 0.35 + Math.random() * 0.4,
    });

    const createRipple = (): Ripple => ({
      x: Math.random() * Math.max(width, 320),
      y: Math.random() * Math.max(height, 480),
      radius: 4 + Math.random() * 18,
      maxRadius: 46 + Math.random() * 58,
      alpha: 0.16 + Math.random() * 0.14,
      speed: 14 + Math.random() * 12,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const petals: Petal[] = Array.from({ length: petalCount }, () => createPetal(true));
    const ripples: Ripple[] = Array.from({ length: rippleCount }, () => createRipple());

    const drawFrame = (now: number) => {
      if (isHidden) {
        lastTime = now;
        rafId = window.requestAnimationFrame(drawFrame);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle water ripples
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        r.radius += r.speed * dt;
        const progress = r.radius / r.maxRadius;
        const currentAlpha = r.alpha * (1 - progress);

        if (progress >= 1) {
          ripples[i] = createRipple();
          ripples[i].radius = 3;
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(250, 244, 232, ${currentAlpha.toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }

      // Drifting ink-edged petals
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.swayPhase += p.swaySpeed * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * 14) * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;

        if (p.y > height + 24 || p.x < -32) {
          petals[i] = createPetal(false);
          petals[i].x = Math.random() * (width + 120);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.alpha;

        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.9, -p.size * 0.25, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.9, -p.size * 0.25, 0, -p.size);
        ctx.fillStyle = p.color;
        ctx.fill();

        // Delicate ink edge to match artwork E & D
        ctx.strokeStyle = 'rgba(22, 32, 56, 0.45)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden) {
        lastTime = performance.now();
      }
    };

    const handleMotionChange = () => {
      if (motionQuery.matches) {
        window.cancelAnimationFrame(rafId);
        ctx.clearRect(0, 0, width, height);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotionChange);

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
