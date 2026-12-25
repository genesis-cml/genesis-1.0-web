import React, { useEffect, useRef, useState } from 'react';
import { scrollWorldState } from '../state/scrollStore';

interface JapaneseScrollRopeProps {
  onPullToHome: () => void;
}

/**
 * Interactive Japanese temple rope (Shimenawa / Suzu cord) hanging down the right edge.
 * Tracks scroll progress from top to bottom; pulling/clicking the bell tassel at the
 * bottom springs the user smoothly back to the Home page.
 */
export const JapaneseScrollRope: React.FC<JapaneseScrollRopeProps> = ({ onPullToHome }) => {
  const [progress, setProgress] = useState(0);
  const [pullOffset, setPullOffset] = useState(0);
  const dragStartY = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setProgress(scrollWorldState.progress);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartY.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartY.current === null) return;
    const delta = Math.max(0, Math.min(48, e.clientY - dragStartY.current));
    setPullOffset(delta);
  };

  const handlePointerUp = () => {
    if (dragStartY.current !== null) {
      if (pullOffset > 14 || progress > 0.12) {
        onPullToHome();
      }
    }
    dragStartY.current = null;
    setPullOffset(0);
  };

  // Show rope stretching from top (min 14% height) down to 84% height as user scrolls
  const ropeTopPct = 10;
  const ropeHeightVh = 14 + progress * 68 + pullOffset * 0.25;
  const isNearBottom = progress > 0.78;

  return (
    <div
      className="fixed right-2.5 top-0 z-40 flex flex-col items-center select-none sm:right-5"
      style={{ top: `${ropeTopPct}vh` }}
    >
      {/* Braided Crimson & Gold Japanese Rope */}
      <div
        className="w-[3px] rounded-full transition-[height] duration-75"
        style={{
          height: `${ropeHeightVh.toFixed(1)}vh`,
          background:
            'repeating-linear-gradient(135deg, #D63628 0px, #D63628 5px, #F4A933 5px, #F4A933 9px, #FAF4E8 9px, #FAF4E8 11px)',
          boxShadow: '0 0 8px rgba(244, 169, 51, 0.35)',
        }}
      />

      {/* Pullable Golden Temple Bell & Tassel */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={isNearBottom ? 'Pull rope to return Home' : 'Scroll rope · Pull to return Home'}
        aria-label="Pull Japanese rope to return to Home page"
        className="group relative -mt-0.5 flex flex-col items-center cursor-grab active:cursor-grabbing touch-none"
      >
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all sm:h-8 sm:w-8 ${
            isNearBottom
              ? 'border-[#FACC15] bg-[#D63628] scale-110 shadow-[0_0_16px_rgba(250,204,21,0.75)]'
              : 'border-[#F4A933]/80 bg-[#050814]/85 group-hover:border-[#FACC15]'
          }`}
        >
          <span className="font-jp-brush text-[10px] text-[#FAF4E8]">鈴</span>
        </div>
        {isNearBottom && (
          <span className="mt-1 whitespace-nowrap rounded bg-[#050814]/85 px-1.5 py-0.5 font-sans-clean text-[9px] font-bold uppercase tracking-widest text-[#FACC15]">
            Pull ↑
          </span>
        )}
      </button>
    </div>
  );
};
