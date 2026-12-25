import React, { useEffect, useRef, useState } from 'react';
import { scrollWorldState } from '../../state/scrollStore';

const TOTAL_FRAMES = 60;
const frameUrl = (idx: number) =>
  `/world/cyber_seq/frame_${String(Math.min(Math.max(idx, 0), TOTAL_FRAMES - 1)).padStart(2, '0')}.webp`;

interface CyberSequenceCanvasProps {
  theme: 'dark' | 'light';
}

export const CyberSequenceCanvas: React.FC<CyberSequenceCanvasProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const framesRef = useRef<(HTMLImageElement | null)[]>(new Array(TOTAL_FRAMES).fill(null));
  const lastDrawnIdx = useRef<number>(-1);
  const [loadPct, setLoadPct] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const priorityIndices = [0, 8, 16, 24, 32, 40, 48, 59];
    let loadedCount = 0;

    const loadFrame = (idx: number): Promise<void> => {
      return new Promise((resolve) => {
        if (cancelled || framesRef.current[idx]) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        img.src = frameUrl(idx);
        img.onload = async () => {
          try {
            if (img.decode) await img.decode();
          } catch {
            // Fallback to onload pixels
          }
          if (!cancelled) {
            framesRef.current[idx] = img;
            loadedCount += 1;
            if (loadedCount <= priorityIndices.length) {
              setLoadPct(Math.round((loadedCount / priorityIndices.length) * 100));
            }
          }
          resolve();
        };
        img.onerror = () => resolve();
      });
    };

    (async () => {
      await Promise.all(priorityIndices.map(loadFrame));
      if (!cancelled) setReady(true);

      // Progressively stream remaining frames in small batches to avoid saturating mobile memory
      const remaining = Array.from({ length: TOTAL_FRAMES }, (_, i) => i).filter(
        (i) => !priorityIndices.includes(i)
      );
      for (let i = 0; i < remaining.length; i += 6) {
        if (cancelled) break;
        await Promise.all(remaining.slice(i, i + 6).map(loadFrame));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      lastDrawnIdx.current = -1; // force redraw on resize
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const drawFrame = (idx: number) => {
      // Find nearest loaded frame if target isn't decoded yet
      let img = framesRef.current[idx];
      if (!img) {
        for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
          if (idx - offset >= 0 && framesRef.current[idx - offset]) {
            img = framesRef.current[idx - offset];
            break;
          }
          if (idx + offset < TOTAL_FRAMES && framesRef.current[idx + offset]) {
            img = framesRef.current[idx + offset];
            break;
          }
        }
      }
      if (!img) return;

      const cw = canvas.width;
      const ch = canvas.height;
      const iw = img.naturalWidth || 1280;
      const ih = img.naturalHeight || 720;
      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;

      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, dx, dy, dw, dh);
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (prefersReduced) {
        if (lastDrawnIdx.current !== 0 && framesRef.current[0]) {
          lastDrawnIdx.current = 0;
          drawFrame(0);
        }
        return;
      }

      scrollWorldState.smoothProgress +=
        (scrollWorldState.progress - scrollWorldState.smoothProgress) * 0.14;
      const targetIdx = Math.min(
        TOTAL_FRAMES - 1,
        Math.max(0, Math.round(scrollWorldState.smoothProgress * (TOTAL_FRAMES - 1)))
      );

      if (targetIdx !== lastDrawnIdx.current) {
        lastDrawnIdx.current = targetIdx;
        drawFrame(targetIdx);
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [ready]);

  return (
    <>
      {/* Real Asset Progress Loader */}
      {!ready && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-[80] bg-[#03060E] flex flex-col items-center justify-center px-6"
        >
          <div className="font-jp-brush text-lg text-[#2EE8DF] tracking-[0.25em] mb-2">
            創世プロトコル
          </div>
          <div className="font-display font-bold text-3xl sm:text-4xl text-[#EAF6FF] mb-6">
            GENESIS <span className="text-[#2EE8DF] font-mono-tech">1.0</span>
          </div>
          <div className="w-56 h-[2px] bg-[#081024] overflow-hidden mb-2">
            <div
              className="h-full bg-gradient-to-r from-[#2346FF] to-[#2EE8DF] transition-all duration-150"
              style={{ width: `${loadPct}%` }}
            />
          </div>
          <div className="font-mono-tech text-[11px] text-[#EAF6FF]/70">{loadPct}%</div>
        </div>
      )}

      {/* Scroll-Scrubbed Blender Image Sequence Canvas */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <canvas
          ref={canvasRef}
          className={`w-full h-full block transition-all duration-500 ${
            theme === 'light' ? 'opacity-25 saturate-75 brightness-125' : 'opacity-95'
          }`}
        />
        <div
          className="absolute inset-0 transition-colors duration-500"
          style={{
            background:
              theme === 'dark'
                ? 'radial-gradient(circle at 60% 45%, rgba(3,6,14,0.18) 0%, rgba(3,6,14,0.78) 100%)'
                : 'radial-gradient(circle at 60% 45%, rgba(232,239,248,0.68) 0%, rgba(232,239,248,0.92) 100%)',
          }}
        />
      </div>
    </>
  );
};
