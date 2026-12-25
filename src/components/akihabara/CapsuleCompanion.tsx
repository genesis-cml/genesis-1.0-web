import React, { useEffect, useRef } from 'react';
import { scrollWorldState } from '../../state/scrollStore';

interface CapsuleCompanionProps {
  activeChapter: number;
  totalChapters: number;
  onNextChapter: () => void;
}

/**
 * Original Pokéball-inspired Akihabara Capsule Orb companion that rolls,
 * floats, and pulses in sync with scroll progress across the 40m street.
 */
export const CapsuleCompanion: React.FC<CapsuleCompanionProps> = ({
  activeChapter,
  totalChapters,
  onNextChapter,
}) => {
  const orbRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = orbRef.current;
      if (el) {
        const p = scrollWorldState.smoothProgress;
        const rotDeg = p * 720; // rolls 2 full turns down the 40m street
        const bobY = Math.sin(performance.now() * 0.0032 + p * 12) * 5;
        el.style.transform = `translate3d(0, ${bobY.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(1)}deg)`;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="fixed right-5 bottom-6 z-40 flex flex-col items-center gap-1.5 sm:right-8 sm:bottom-8">
      <button
        ref={orbRef}
        type="button"
        onClick={onNextChapter}
        title="Next District"
        aria-label={`Capsule Companion · District ${activeChapter + 1} of ${totalChapters} · Click for next`}
        className="group relative h-12 w-12 rounded-full shadow-lg shadow-black/40 transition-transform hover:scale-110 cursor-pointer sm:h-14 sm:w-14"
      >
        <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-md">
          {/* Top Crimson/Coral Dome */}
          <path d="M 6,50 A 44,44 0 0,1 94,50 Z" fill="#EF4444" stroke="#0B0F19" strokeWidth="4" />
          {/* Highlight arc */}
          <path
            d="M 22,26 A 32,32 0 0,1 46,16"
            fill="none"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Bottom Pearl Dome */}
          <path d="M 6,50 A 44,44 0 0,0 94,50 Z" fill="#F8FAFC" stroke="#0B0F19" strokeWidth="4" />
          {/* Center Midnight Band */}
          <rect x="6" y="45" width="88" height="10" fill="#0B0F19" />
          {/* Center Glowing Core Button */}
          <circle cx="50" cy="50" r="14" fill="#0B0F19" />
          <circle cx="50" cy="50" r="9" fill="#38BDF8" className="group-hover:fill-[#FACC15] transition-colors" />
          <circle cx="50" cy="50" r="4" fill="#FFFFFF" />
        </svg>
      </button>
      <span className="font-numeral text-[10px] font-bold tracking-[0.2em] text-white/80 ink-text-shadow">
        0{activeChapter + 1}/0{totalChapters}
      </span>
    </div>
  );
};
