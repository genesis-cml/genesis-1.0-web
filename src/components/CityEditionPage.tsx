import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowDown, ArrowUpRight, ChevronDown, Clock, Handshake, MapPin, Moon, Sun } from 'lucide-react';
import { CITY_DOMAINS } from '../data/cityDomains';
import { FAQ_ITEMS, GUIDELINES, SPONSOR_TIERS } from '../data/genesisData';
import { registerProgressBar } from '../state/scrollStore';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { ResponsivePicture } from './ResponsivePicture';
import { GatLogo } from './GatLogo';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface CityEditionPageProps {
  theme: 'night' | 'day';
  onToggleTheme: () => void;
  onOpenPartner: () => void;
}

const V1_PRIZES = [
  { rank: '01', title: '1st Place', amount: '25K', detail: 'Grand Champion' },
  { rank: '02', title: '2nd Place', amount: '15K', detail: 'First Runner-Up' },
  { rank: '03', title: '3rd Place', amount: '10K', detail: 'Second Runner-Up' },
  { rank: '04', title: 'Special Award I', amount: '5K', detail: 'Best Social Impact' },
  { rank: '05', title: 'Special Award II', amount: '5K', detail: 'Best UI/UX & Open Innovation' },
];

export const CityEditionPage: React.FC<CityEditionPageProps> = ({
  theme,
  onToggleTheme,
  onOpenPartner,
}) => {
  const isNight = theme === 'night';
  const [selectedCityIdx, setSelectedCityIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const pageWrapRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerProgressBar(progressRef.current);
    return () => registerProgressBar(null);
  }, []);

  // Smooth GSAP ScrollTrigger Page-to-Page Transitions
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.utils.toArray<HTMLElement>('.page-transition-section').forEach((sec) => {
        gsap.fromTo(
          sec,
          { opacity: 0.15, y: 56, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sec,
              start: 'top 88%',
              end: 'top 25%',
              scrub: 0.75,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    },
    { scope: pageWrapRef }
  );

  // Page-to-Page Wipe Transition on Nav Click
  const navigateWithTransition = (id: string) => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !curtainRef.current) {
      scrollToSection(id);
      return;
    }

    const tl = gsap.timeline();
    tl.fromTo(
      curtainRef.current,
      { scaleY: 0, transformOrigin: 'bottom center' },
      { scaleY: 1, duration: 0.24, ease: 'power3.in' }
    )
      .call(() => scrollToSection(id, true))
      .to(curtainRef.current, {
        scaleY: 0,
        transformOrigin: 'top center',
        duration: 0.32,
        ease: 'power3.out',
      });
  };

  const activeCity = CITY_DOMAINS[selectedCityIdx];

  return (
    <div
      ref={pageWrapRef}
      className={`relative z-10 transition-colors duration-300 ${
        isNight ? 'text-[#F1F5F9] text-3d-shadow' : 'text-[#0F172A]'
      }`}
    >
      {/* Page-to-Page Transition Curtain */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className={`fixed inset-0 z-[65] pointer-events-none ${
          isNight
            ? 'bg-gradient-to-b from-[#05070E] via-[#0B1736] to-[#05070E]'
            : 'bg-gradient-to-b from-[#E2EDF9] via-[#BAE6FD] to-[#E2EDF9]'
        }`}
        style={{ transform: 'scaleY(0)' }}
      />

      {/* =========================================================
          TOP ROUTE BAR WITH GAT CREST & DAY/NIGHT TOGGLE
          ========================================================= */}
      <header className="fixed top-0 inset-x-0 z-40">
        <div className="h-[2.5px] w-full bg-white/10 overflow-hidden">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#38BDF8] via-[#F43F5E] to-[#34D399]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 backdrop-blur-md bg-black/25 border-b border-white/10">
          <button
            type="button"
            onClick={() => navigateWithTransition('city-hero')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <GatLogo compact />
            <span className="font-anime text-sm sm:text-base tracking-wide">
              GENESIS <span className="text-[#38BDF8] font-mono-tech">1.0</span>
            </span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 font-mono-tech text-xs">
            {[
              { id: 'city-domains', label: 'DOMAINS' },
              { id: 'city-prizes', label: 'PRIZES' },
              { id: 'city-guidelines', label: 'GUIDELINES' },
              { id: 'city-timeline', label: 'TIMELINE' },
              { id: 'city-sponsors', label: 'SPONSORS' },
              { id: 'city-faq', label: 'FAQ' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateWithTransition(item.id)}
                className="opacity-80 hover:text-[#38BDF8] hover:opacity-100 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
              className="inline-flex items-center gap-1.5 px-3 h-9 border border-current/25 font-mono-tech text-[11px] rounded-sm cursor-pointer hover:border-[#38BDF8]"
            >
              {isNight ? <Sun className="w-3.5 h-3.5 text-[#FBBF24]" /> : <Moon className="w-3.5 h-3.5 text-[#0284C7]" />}
              <span className="hidden sm:inline">{isNight ? 'DAY' : 'NIGHT'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPartner}
              className="inline-flex items-center gap-1.5 px-4 h-9 bg-[#38BDF8] text-[#05070E] font-display font-bold text-xs tracking-wide rounded-sm cursor-pointer hover:brightness-110"
            >
              Partner With Us
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================
          01. HOMEPAGE — TOKYO HERO + ANIME FUSION
          ========================================================= */}
      <section
        id="city-hero"
        className="relative min-h-[100svh] flex items-center px-5 sm:px-10 max-w-[1440px] mx-auto pt-16 overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full">
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="flex justify-center lg:justify-start">
              <GatLogo />
            </div>
            <h1 className="font-anime text-5xl sm:text-8xl tracking-tight">
              GENESIS <span className="text-[#38BDF8] font-mono-tech">1.0</span>
            </h1>
            <p className="text-sm sm:text-base opacity-90 max-w-lg mx-auto lg:mx-0">
              A 36-hour engineering hackathon hosted at Global Academy of Technology across five domains.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
              {CITY_DOMAINS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCityIdx(idx);
                    navigateWithTransition('city-domains');
                  }}
                  className="px-3.5 py-2 border border-white/20 hover:border-white/75 transition-colors cursor-pointer flex items-center gap-2 text-xs font-mono-tech"
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.accent }} />
                  <span>{c.city}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateWithTransition('city-domains')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#38BDF8] text-[#05070E] font-display font-bold text-sm rounded-sm cursor-pointer hover:brightness-110"
              >
                Explore Domains
                <ArrowDown className="w-4 h-4" />
              </button>
              <span className="inline-flex items-center gap-2 px-5 py-3 border border-white/25 text-slate-300 font-mono-tech text-xs rounded-sm">
                <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                REGISTRATION · COMING SOON
              </span>
            </div>
          </div>

          {/* Right: Clean Centered Entrance Framing (3D Blender Character & Campus live right behind) */}
          <div className="lg:col-span-5 hidden lg:block" />
        </div>
      </section>

      {/* =========================================================
          02. DOMAINS — CITY + ANIME FUSION STAGE
          ========================================================= */}
      <section
        id="city-domains"
        className="page-transition-section relative min-h-[100svh] flex flex-col justify-center px-5 sm:px-10 max-w-[1440px] mx-auto py-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="font-mono-tech text-xs text-[#38BDF8] tracking-widest">
                02 · CITY TRACKS
              </div>
              <h2 className="font-anime text-4xl sm:text-5xl mt-1">Domains</h2>
            </div>

            <div className="divide-y divide-white/15 border-t border-b border-white/15">
              {CITY_DOMAINS.map((city, idx) => {
                const isSelected = idx === selectedCityIdx;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => setSelectedCityIdx(idx)}
                    className="w-full py-4 flex items-center justify-between text-left cursor-pointer group"
                  >
                    <div className="flex items-baseline gap-4">
                      <span
                        className="font-mono-tech text-xs"
                        style={{ color: isSelected ? city.accent : 'rgba(241,245,249,0.5)' }}
                      >
                        {city.code}
                      </span>
                      <div>
                        <div className="font-anime text-xl sm:text-2xl group-hover:translate-x-1 transition-transform">
                          {city.city}
                        </div>
                        <div className="font-mono-tech text-xs opacity-75 mt-0.5">
                          {city.domainTitle} · {city.campusSpot}
                        </div>
                      </div>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 transition-opacity"
                      style={{ color: city.accent, opacity: isSelected ? 1 : 0.25 }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Real GAT Campus Location Showcase */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-current/25">
              <ResponsivePicture
                key={`bg-${activeCity.id}`}
                desktopSrc={activeCity.desktopImg}
                mobileSrc={activeCity.mobileImg}
                alt={activeCity.imgAlt}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(5,7,14,0.12) 0%, rgba(5,7,14,0.86) 100%)',
                }}
              />

              <div className="absolute top-4 left-4 flex items-center gap-2 font-mono-tech text-xs text-[#F1F5F9]">
                <MapPin className="w-3.5 h-3.5" style={{ color: activeCity.accent }} />
                <span>{activeCity.campusSpot} · {activeCity.coords}</span>
              </div>

              <div className="absolute bottom-5 left-5 right-5 z-20 text-[#F1F5F9]">
                <div className="font-mono-tech text-xs tracking-widest" style={{ color: activeCity.accent }}>
                  {activeCity.code} · {activeCity.campusSpot.toUpperCase()}
                </div>
                <h3 className="font-anime text-2xl sm:text-4xl mt-1">
                  {activeCity.city} — {activeCity.domainTitle}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-300">
              <p>{activeCity.summary}</p>
              <div className="flex flex-wrap gap-3 font-mono-tech text-xs" style={{ color: activeCity.accent }}>
                {activeCity.focusAreas.map((f) => (
                  <span key={f}>· {f}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          03. PRIZES — 60K POOL + SAPPORO SORA FUSION
          ========================================================= */}
      <section
        id="city-prizes"
        className="page-transition-section relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-white/15 overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-14">
          <div className="lg:col-span-12 space-y-2">
            <div className="font-mono-tech text-xs text-[#38BDF8] tracking-widest">
              03 · REWARDS
            </div>
            <h2 className="font-anime text-4xl sm:text-6xl">60K Prize Pool</h2>
            <div className="font-mono-tech text-sm text-[#38BDF8] pt-1">
              25K + 15K + 10K + 5K + 5K
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 border-t border-b border-white/20 py-10">
          {V1_PRIZES.map((p) => (
            <div key={p.rank} className="space-y-2 border-l border-white/15 pl-5 first:border-l-0 first:pl-0">
              <span className="font-mono-tech text-xs text-slate-400">{p.rank}</span>
              <div className="font-mono-tech text-4xl sm:text-5xl font-bold text-[#38BDF8]">
                {p.amount}
              </div>
              <div className="font-anime text-lg">{p.title}</div>
              <div className="text-xs text-slate-300">{p.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          04. GUIDELINES + KYOTO KAITO FUSION
          ========================================================= */}
      <section
        id="city-guidelines"
        className="page-transition-section relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end"
      >
        <div className="lg:col-span-4 space-y-6">
          <div>
            <div className="font-mono-tech text-xs text-[#F43F5E] tracking-widest">04 · RULES</div>
            <h2 className="font-anime text-4xl sm:text-5xl mt-1">Guidelines</h2>
          </div>
        </div>

        <div className="lg:col-span-8 divide-y divide-white/15 border-t border-white/20">
          {GUIDELINES.map((g) => (
            <div key={g.num} className="py-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
              <span className="font-mono-tech text-sm text-[#38BDF8] shrink-0">{g.num}</span>
              <div>
                <h3 className="font-anime text-xl">{g.title}</h3>
                <p className="text-sm text-slate-300 mt-1">{g.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          05. TIMELINE & JURY — COMING SOON + NAGANO REN FUSION
          ========================================================= */}
      <section
        id="city-timeline"
        className="page-transition-section relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
      >
        <div className="lg:col-span-6 space-y-3">
          <div className="font-mono-tech text-xs text-[#38BDF8] tracking-widest">05 · SCHEDULE</div>
          <h2 className="font-anime text-4xl sm:text-5xl">Timeline</h2>
          <div className="font-mono-tech text-lg text-[#F43F5E] tracking-widest pt-1">
            COMING SOON
          </div>
          <p className="text-sm opacity-80">
            Round schedules, problem statement release, and checkpoint hours will be announced soon.
          </p>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="font-mono-tech text-xs text-[#38BDF8] tracking-widest">EVALUATION</div>
          <h2 className="font-anime text-4xl sm:text-5xl">Jury</h2>
          <div className="font-mono-tech text-lg text-[#F43F5E] tracking-widest pt-1">
            COMING SOON
          </div>
          <p className="text-sm opacity-80">
            Industry judges and domain mentors lineup will be revealed soon.
          </p>
        </div>
      </section>

      {/* =========================================================
          06. SPONSORS + PARTNER WITH US FORM TRIGGER
          ========================================================= */}
      <section
        id="city-sponsors"
        className="page-transition-section relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-white/15"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="font-mono-tech text-xs text-[#38BDF8] tracking-widest">06 · PARTNERS</div>
            <h2 className="font-anime text-4xl sm:text-5xl mt-1">Sponsors</h2>
          </div>
          <button
            type="button"
            onClick={onOpenPartner}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#38BDF8] text-[#05070E] font-display font-bold text-sm rounded-sm cursor-pointer hover:brightness-110 shrink-0"
          >
            <Handshake className="w-4 h-4" />
            Partner With Us
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-b border-white/15 py-8">
          {SPONSOR_TIERS.map((s) => (
            <div key={s.tier} className="space-y-2">
              <span className="font-mono-tech text-xs text-[#38BDF8]">{s.tier}</span>
              <h3 className="font-anime text-2xl">{s.slots}</h3>
              <p className="text-sm text-slate-300">{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          07. FAQ & REGISTRATION (COMING SOON) + OSAKA CYBER FUSION
          ========================================================= */}
      <section
        id="city-faq"
        className="page-transition-section relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end"
      >
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="font-mono-tech text-xs text-[#38BDF8] tracking-widest">07 · SUPPORT</div>
            <h2 className="font-anime text-4xl sm:text-5xl mt-1">FAQ</h2>
          </div>
          <div className="pt-4 space-y-2 border-t border-white/15">
            <div className="font-mono-tech text-xs text-[#F43F5E]">REGISTRATION</div>
            <div className="font-anime text-2xl">COMING SOON</div>
          </div>
        </div>

        <div className="lg:col-span-7 divide-y divide-white/15 border-t border-b border-white/15">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left text-base font-display font-bold hover:text-[#38BDF8] cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#38BDF8] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && <p className="pb-4 text-sm text-slate-300">{item.answer}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-white/15 py-8 px-5 sm:px-10 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono-tech text-slate-400">
        <span>GENESIS 1.0 · TOKYO · KYOTO · OSAKA · SAPPORO · NAGANO</span>
        <span>REGISTRATION · COMING SOON</span>
      </footer>
    </div>
  );
};
