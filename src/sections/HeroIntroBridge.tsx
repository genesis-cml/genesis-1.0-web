import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowDown, ArrowUpRight, RotateCw } from 'lucide-react';
import { INTRO_STATS } from '../data/genesisData';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { ResponsivePicture } from '../components/ResponsivePicture';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface HeroIntroBridgeProps {
  onOpenRegister: () => void;
  onReplayPortal: () => void;
}

export const HeroIntroBridge: React.FC<HeroIntroBridgeProps> = ({
  onOpenRegister,
  onReplayPortal,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.from('.kyoto-hero-in', {
        y: 26,
        opacity: 0,
        duration: 0.9,
        stagger: 0.09,
        ease: 'power3.out',
      });

      gsap.to('.kyoto-hero-char', {
        yPercent: -10,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
      });

      gsap.from('.kyoto-ledger-item', {
        y: 20,
        opacity: 0,
        stagger: 0.08,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#intro',
          start: 'top 80%',
          once: true,
        },
      });
    },
    { scope: rootRef }
  );

  return (
    <div ref={rootRef} className="relative">
      {/* =======================================================
          01. HERO — Japanese Editorial Poster × Open 3D Pagoda
          ======================================================= */}
      <section
        id="hero"
        className="relative min-h-[100svh] flex flex-col justify-between pt-24 pb-8 sm:pt-28 sm:pb-12 overflow-hidden"
      >
        {/* Oversized Subtle Brush Kanji Watermark */}
        <div
          aria-hidden="true"
          className="type-jp-watermark hidden md:block absolute left-8 bottom-10 text-[22vw] z-0"
        >
          創
        </div>

        {/* Vertical Calligraphy Margin Note */}
        <div
          aria-hidden="true"
          className="hidden xl:block tategaki font-jp-editorial text-xl tracking-[0.44em] text-[var(--accent-indigo)] opacity-75 absolute left-10 top-36 z-10"
        >
          創世・京都様式
        </div>

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          {/* Left Typographic Monument */}
          <div className="lg:col-span-7 space-y-6 lg:pl-14">
            <div className="kyoto-hero-in flex items-center gap-4">
              <span className="hanko-seal text-sm sm:text-base font-bold px-2 py-1.5">創世</span>
              <span className="font-tech text-[11px] text-[var(--text-muted)]">
                01 · HACKATHON
              </span>
            </div>

            <h1 className="kyoto-hero-in type-h1">
              <span className="block">GENESIS</span>
              <span className="block italic text-[var(--accent-vermilion)]">1.0</span>
            </h1>

            <div className="kyoto-hero-in h-[1px] w-32 bg-[var(--accent-vermilion)]" />

            <div className="kyoto-hero-in flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 max-w-sm sm:max-w-none pt-2">
              <button
                type="button"
                onClick={onOpenRegister}
                className="btn-genesis-primary w-full sm:w-auto"
              >
                Register Squad
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('domains')}
                className="btn-genesis-secondary w-full sm:w-auto"
              >
                Domains
              </button>
            </div>
          </div>

          {/* Right Hanging Ukiyo-e Character Plate (Aoto) */}
          <div className="kyoto-hero-char lg:col-span-5 flex justify-center lg:justify-end">
            <div className="kakemono-frame w-[250px] sm:w-[320px] lg:w-[360px] h-[340px] sm:h-[440px] lg:h-[520px] px-4 pt-6 flex flex-col justify-between overflow-hidden">
              <div className="flex items-start justify-between text-[var(--text-muted)]">
                <span className="font-tech text-[10px]">FIG. 01</span>
                <span className="tategaki font-jp-editorial text-sm text-[var(--accent-vermilion)] tracking-[0.25em]">
                  青翔
                </span>
              </div>
              <ResponsivePicture
                desktopSrc="/assets/anime/male_aoto_shine.webp"
                mobileSrc="/assets/anime/male_aoto_shine-mobile.webp"
                alt="Aoto character illustration"
                loading="eager"
                fetchPriority="high"
                className="w-full h-[88%] character-alive"
                imgClassName="w-full h-full object-contain object-bottom character-feather-mask"
              />
            </div>
          </div>
        </div>

        {/* Bottom Editorial Strip */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-8 flex items-center justify-between gap-4 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={onReplayPortal}
            className="inline-flex items-center gap-2 font-tech text-[10px] text-[var(--text-primary)] hover:text-[var(--accent-vermilion)] transition-colors cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            SHŌJI
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('intro')}
            aria-label="Scroll to overview"
            className="inline-flex items-center gap-2 font-tech text-[10px] text-[var(--text-primary)] hover:text-[var(--accent-vermilion)] transition-colors cursor-pointer"
          >
            SCROLL
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* =======================================================
          02. ABOUT — Hairline Museum Ledger Band
          ======================================================= */}
      <section
        id="intro"
        className="relative py-24 sm:py-32 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 backdrop-blur-sm"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end mb-16">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-3">
                <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                  02 · ABOUT
                </span>
                <span className="font-jp-editorial text-lg">概要</span>
              </div>
              <h2 className="type-h2">Thirty-six hours. Five domains.</h2>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end">
              <span className="hanko-seal text-lg px-3 py-2">参拾六時</span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--border-strong)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
            {INTRO_STATS.map((stat) => (
              <div key={stat.label} className="kyoto-ledger-item py-8 sm:py-10 px-4 sm:px-8">
                <div className="type-num text-4xl sm:text-6xl text-[var(--text-primary)]">
                  {stat.value}
                </div>
                <div className="font-tech text-[11px] text-[var(--accent-vermilion)] mt-3">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
