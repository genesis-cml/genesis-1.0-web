import React, { useState } from 'react';
import { ArrowDown, ArrowUpRight, ChevronDown, X } from 'lucide-react';
import { GENESIS_CONFIG, TrackItem } from '../config/genesisConfig';
import { scrollToSection } from '../hooks/useSmoothScroll';

interface ChaptersOverlayProps {
  activeTrack: TrackItem | null;
  onSelectTrack: (track: TrackItem | null) => void;
  onOpenRegister: (domainId?: string) => void;
}

/**
 * Layer-free anime-style Japanese typography synced directly to the 3D flythrough.
 */
export const ChaptersOverlay: React.FC<ChaptersOverlayProps> = ({
  activeTrack,
  onSelectTrack,
  onOpenRegister,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <main className="relative z-10 pointer-events-none text-3d-shadow">
      {/* =========================================================
          01. HERO (0–15%): Centered Anime Title + Vertical Brush
          ========================================================= */}
      <section
        id="ch1-hero"
        className="relative min-h-[115svh] flex flex-col items-center justify-center text-center px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block tategaki font-jp-brush text-2xl tracking-[0.45em] text-[#FF2A3B]/85 absolute left-8 top-1/2 -translate-y-1/2"
        >
          創世プロトコル・零式
        </div>

        <div className="pointer-events-auto space-y-5">
          <div className="font-jp-brush text-xl sm:text-3xl tracking-[0.28em] text-[#FF2A3B]">
            {GENESIS_CONFIG.brand.jpTitle}
          </div>
          <h1 className="font-anime text-5xl sm:text-8xl tracking-tight text-[#FFF2F3]">
            {GENESIS_CONFIG.brand.name}{' '}
            <span className="text-[#FF2A3B] font-mono-tech">{GENESIS_CONFIG.brand.version}</span>
          </h1>
          <p className="text-sm sm:text-base text-[#FFF2F3]/85 max-w-md mx-auto">
            {GENESIS_CONFIG.brand.tagline}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenRegister()}
              className="btn-cyber-primary"
            >
              Register
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('ch2-about')}
              className="btn-cyber-secondary"
            >
              Begin Journey
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* =========================================================
          02. ABOUT (15–30%): Alley Descent
          ========================================================= */}
      <section
        id="ch2-about"
        className="relative min-h-[115svh] flex flex-col items-center justify-center text-center px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block tategaki font-jp-brush text-xl tracking-[0.45em] text-[#FF2A3B]/75 absolute left-8 top-1/2 -translate-y-1/2"
        >
          夜間領域・開発概要
        </div>

        <div className="space-y-4">
          <div className="font-jp-brush text-xl sm:text-2xl tracking-[0.28em] text-[#FF2A3B]">
            零二 · 開催概要
          </div>
          <h2 className="font-anime text-3xl sm:text-6xl text-[#FFF2F3]">
            36 Hours · 05 Domains · $10,000
          </h2>
          <div className="font-mono-tech text-xs sm:text-sm text-[#FFF2F3]/75 tracking-wider">
            {GENESIS_CONFIG.event.dates} · {GENESIS_CONFIG.event.venue}
          </div>
        </div>
      </section>

      {/* =========================================================
          03. TRACKS (30–50%): Shrine-Tech Hall
          ========================================================= */}
      <section
        id="ch3-tracks"
        className="relative min-h-[135svh] flex flex-col items-center justify-center text-center px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block tategaki font-jp-brush text-xl tracking-[0.45em] text-[#FF2A3B]/75 absolute left-8 top-1/2 -translate-y-1/2"
        >
          五つノ道・技術領域
        </div>

        <div className="pointer-events-auto space-y-6">
          <div className="font-jp-brush text-xl sm:text-2xl tracking-[0.28em] text-[#FF2A3B]">
            零三 · 五つの技術領域
          </div>
          <h2 className="font-anime text-4xl sm:text-6xl text-[#FFF2F3]">
            Five Domains
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 pt-2">
            {GENESIS_CONFIG.tracks.map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track)}
                className="text-left group cursor-pointer"
              >
                <div className="font-jp-brush text-sm text-[#FF2A3B] tracking-widest">
                  {track.index} · {track.jpTitle}
                </div>
                <div className="font-anime text-xl sm:text-2xl text-[#FFF2F3] group-hover:text-[#FF2A3B] transition-colors">
                  {track.title}
                </div>
                <div className="font-mono-tech text-[10px] text-[#FFF2F3]/60 mt-0.5">
                  {track.summary}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          04. TIMELINE (50–65%): Centered Middle Timeline
          ========================================================= */}
      <section
        id="ch4-timeline"
        className="relative min-h-[115svh] flex flex-col items-center justify-center text-center px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block tategaki font-jp-brush text-xl tracking-[0.45em] text-[#FF2A3B]/75 absolute left-8 top-1/2 -translate-y-1/2"
        >
          燈籠橋・進行日程
        </div>

        <div className="max-w-2xl w-full space-y-6">
          <div className="font-jp-brush text-xl sm:text-2xl tracking-[0.28em] text-[#FF2A3B]">
            零四 · 進行日程
          </div>
          <h2 className="font-anime text-4xl sm:text-6xl text-[#FFF2F3]">
            Timeline
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 pt-2">
            {GENESIS_CONFIG.timelineMilestones.map((m) => (
              <div key={m.step} className="space-y-1">
                <div className="font-mono-tech text-xs text-[#FF2A3B]">{m.step}</div>
                <div className="font-anime text-lg text-[#FFF2F3]">{m.label}</div>
                <div className="font-mono-tech text-[11px] text-[#FFF2F3]/70">{m.status}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =========================================================
          05. PRIZES & SPONSORS (65–82%): Pagoda Tower Climb
          ========================================================= */}
      <section
        id="ch5-prizes"
        className="relative min-h-[115svh] flex flex-col items-center justify-center text-center px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block tategaki font-jp-brush text-xl tracking-[0.45em] text-[#FF2A3B]/75 absolute left-8 top-1/2 -translate-y-1/2"
        >
          五重塔・賞金協賛
        </div>

        <div className="space-y-5 max-w-2xl">
          <div className="font-jp-brush text-xl sm:text-2xl tracking-[0.28em] text-[#FF2A3B]">
            零五 · 賞金と協賛
          </div>
          <h2 className="font-anime text-4xl sm:text-6xl text-[#FFF2F3]">
            $10,000 Prize Pool
          </h2>
          <div className="grid grid-cols-3 gap-4 pt-2 font-mono-tech">
            <div>
              <div className="text-2xl sm:text-3xl text-[#FF2A3B] font-bold">$4,500</div>
              <div className="text-[11px] text-[#FFF2F3]/75">1ST PLACE</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl text-[#FFF2F3] font-bold">$2,500</div>
              <div className="text-[11px] text-[#FFF2F3]/75">2ND PLACE</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl text-[#FFF2F3] font-bold">$1,250</div>
              <div className="text-[11px] text-[#FFF2F3]/75">3RD PLACE</div>
            </div>
          </div>
          <div className="text-xs sm:text-sm text-[#FFF2F3]/80 pt-1">
            {GENESIS_CONFIG.event.sponsors}
          </div>
        </div>
      </section>

      {/* =========================================================
          06. FAQ & REGISTER (82–100%): Energy Portal
          ========================================================= */}
      <section
        id="ch6-register"
        className="relative min-h-[120svh] flex flex-col items-center justify-between text-center pt-24 pb-8 px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block tategaki font-jp-brush text-xl tracking-[0.45em] text-[#FF2A3B]/75 absolute left-8 top-1/2 -translate-y-1/2"
        >
          終着門・参戦登録
        </div>

        <div className="pointer-events-auto my-auto space-y-6 max-w-xl w-full">
          <div className="font-jp-brush text-xl sm:text-2xl tracking-[0.28em] text-[#FF2A3B]">
            零六 · 参戦登録
          </div>
          <h2 className="font-anime text-5xl sm:text-7xl text-[#FFF2F3]">
            {GENESIS_CONFIG.brand.name}{' '}
            <span className="text-[#FF2A3B] font-mono-tech">{GENESIS_CONFIG.brand.version}</span>
          </h2>

          {/* Interactive Layer-Free FAQ */}
          <div className="divide-y divide-[#FF2A3B]/25 text-left border-t border-b border-[#FF2A3B]/25">
            {GENESIS_CONFIG.faq.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-3 flex items-center justify-between gap-4 text-sm font-display font-bold text-[#FFF2F3] hover:text-[#FF2A3B] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#FF2A3B] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-3 text-xs sm:text-sm text-[#FFF2F3]/75">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onOpenRegister()}
              className="btn-cyber-primary"
            >
              Register Squad
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <footer className="text-xs text-[#FFF2F3]/65 font-mono-tech">
          {GENESIS_CONFIG.brand.name} {GENESIS_CONFIG.brand.version} · {GENESIS_CONFIG.event.dates} · {GENESIS_CONFIG.event.venue}
        </footer>
      </section>

      {/* Detail Dialog when clicking a Track */}
      {activeTrack && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 pointer-events-auto bg-[#040203]/85 backdrop-blur-md flex items-center justify-center p-5"
          onClick={() => onSelectTrack(null)}
        >
          <div
            className="max-w-md w-full bg-[#0A0204]/95 border border-[#FF2A3B]/60 p-6 sm:p-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-jp-brush text-sm text-[#FF2A3B]">
                {activeTrack.index} · {activeTrack.jpTitle}
              </span>
              <button
                type="button"
                onClick={() => onSelectTrack(null)}
                aria-label="Close track details"
                className="w-8 h-8 flex items-center justify-center border border-[#FF2A3B]/50 text-[#FFF2F3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="font-anime text-2xl text-[#FFF2F3]">{activeTrack.title}</h3>
            <p className="text-sm text-[#FFF2F3]/80">{activeTrack.summary}</p>
            <button
              type="button"
              onClick={() => {
                const id = activeTrack.id;
                onSelectTrack(null);
                onOpenRegister(id);
              }}
              className="btn-cyber-primary w-full"
            >
              Register for {activeTrack.title}
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
