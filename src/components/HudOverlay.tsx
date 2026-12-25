import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Volume2, VolumeX } from 'lucide-react';
import { GENESIS_CONFIG } from '../config/genesisConfig';
import { registerProgressBar } from '../state/scrollStore';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { ambientAudio } from '../utils/ambientSound';

interface HudOverlayProps {
  activeChapter: number;
  onOpenRegister: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({ activeChapter, onOpenRegister }) => {
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    registerProgressBar(progressRef.current);
    return () => registerProgressBar(null);
  }, []);

  const toggleSound = () => {
    const next = ambientAudio.toggle();
    setSoundOn(next);
  };

  const current = GENESIS_CONFIG.chapters[activeChapter] || GENESIS_CONFIG.chapters[0];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 pointer-events-none">
        <div className="h-[2.5px] w-full bg-[#5C060E]/40 overflow-hidden">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#B80F1E] to-[#FF2A3B]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3 text-3d-shadow">
          <button
            type="button"
            onClick={() => scrollToSection('ch1-hero')}
            className="pointer-events-auto flex items-center gap-2.5 cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-[#FF2A3B]" />
            <span className="font-anime text-sm sm:text-base tracking-wide text-[#FFF2F3]">
              {GENESIS_CONFIG.brand.name}{' '}
              <span className="text-[#FF2A3B] font-mono-tech">{GENESIS_CONFIG.brand.version}</span>
            </span>
            <span className="hidden sm:inline font-jp-brush text-sm text-[#FF2A3B] border-l border-[#FF2A3B]/40 pl-2.5">
              創世
            </span>
          </button>

          <div className="pointer-events-auto flex items-center gap-3 sm:gap-4">
            <div className="hidden md:flex items-center gap-2 font-mono-tech text-xs text-[#FFF2F3]/85">
              <span className="text-[#FF2A3B]">{current.index}</span>
              <span>{current.title.toUpperCase()}</span>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
              aria-pressed={soundOn}
              className="inline-flex items-center justify-center w-9 h-9 text-[#FFF2F3] hover:text-[#FF2A3B] transition-colors cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-[#FF2A3B]" /> : <VolumeX className="w-4 h-4 text-[#FFF2F3]/70" />}
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('ch6-register')}
              className="hidden sm:inline-flex items-center font-mono-tech text-xs text-[#FFF2F3]/85 hover:text-[#FF2A3B] transition-colors cursor-pointer"
            >
              Skip to Register
            </button>

            <button
              type="button"
              onClick={onOpenRegister}
              className="btn-cyber-primary min-h-[38px] px-4 py-1.5 text-xs"
            >
              Register
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Chapter Indicator Jump Rail */}
      <nav
        aria-label="Chapter Navigation"
        className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-2.5"
      >
        {GENESIS_CONFIG.chapters.map((ch, idx) => {
          const isActive = idx === activeChapter;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => scrollToSection(ch.id)}
              aria-label={`Jump to ${ch.index} ${ch.title}`}
              className="group relative flex items-center justify-end h-5 cursor-pointer text-3d-shadow"
            >
              <span
                className={`hidden sm:block mr-3 font-mono-tech text-[11px] tracking-wider transition-opacity ${
                  isActive
                    ? 'opacity-100 text-[#FF2A3B]'
                    : 'opacity-0 group-hover:opacity-90 text-[#FFF2F3]/75'
                }`}
              >
                {ch.index} {ch.title}
              </span>
              <span
                className="block rounded-full transition-all duration-200"
                style={{
                  width: isActive ? '24px' : '8px',
                  height: '4px',
                  background: isActive ? '#FF2A3B' : 'rgba(255, 242, 243, 0.35)',
                }}
              />
            </button>
          );
        })}
      </nav>
    </>
  );
};
