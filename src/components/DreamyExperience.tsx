import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowDown, ArrowUpRight, ChevronDown, Clock, Handshake, Mail, Menu, X } from 'lucide-react';
import { DOMAINS, FAQ_ITEMS, GUIDELINES, SPONSOR_TIERS } from '../data/genesisData';
import { registerProgressBar } from '../state/scrollStore';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { ResponsivePicture } from './ResponsivePicture';
import { GatLogo } from './GatLogo';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface DreamyExperienceProps {
  onOpenPartner: () => void;
}

const SECTIONS = [
  { id: 'home', num: '01', label: 'Home' },
  { id: 'domains', num: '02', label: 'Domains' },
  { id: 'prizes', num: '03', label: 'Prizes' },
  { id: 'guidelines', num: '04', label: 'Guidelines' },
  { id: 'timeline', num: '05', label: 'Timeline' },
  { id: 'sponsors', num: '06', label: 'Sponsors' },
  { id: 'jury', num: '07', label: 'Jury' },
  { id: 'organizers', num: '08', label: 'Organizers' },
  { id: 'faq', num: '09', label: 'FAQ' },
];

const PRIZES_60K = [
  { rank: '01', title: '1st Place', amount: '₹25,000', note: 'Grand Champion' },
  { rank: '02', title: '2nd Place', amount: '₹15,000', note: 'First Runner-Up' },
  { rank: '03', title: '3rd Place', amount: '₹10,000', note: 'Second Runner-Up' },
  { rank: '04', title: 'Social Impact', amount: '₹5,000', note: 'Best Social Impact' },
  { rank: '05', title: 'UI/UX & Innovation', amount: '₹5,000', note: 'Best UI/UX or Open Innovation' },
];

const SECTION_BACKDROPS = [
  {
    id: 'home',
    desktop: '/assets/textures/pexels_crimson_clouds.webp',
    mobile: '/assets/backgrounds/pexels_shinjuku_alley_portrait-mobile.webp',
    tint: 'linear-gradient(135deg, rgba(28,23,68,0.62) 0%, rgba(124,58,136,0.34) 48%, rgba(251,146,120,0.22) 100%)',
  },
  {
    id: 'domains',
    desktop: '/assets/environments/pexels_tokyo_neon_rain.webp',
    mobile: '/assets/environments/pexels_tokyo_neon_rain-mobile.webp',
    tint: 'linear-gradient(180deg, rgba(16,18,48,0.72) 0%, rgba(49,46,129,0.42) 55%, rgba(18,18,40,0.78) 100%)',
  },
  {
    id: 'prizes',
    desktop: '/assets/environments/pexels_azumino_mist.webp',
    mobile: '/assets/environments/pexels_azumino_mist-mobile.webp',
    tint: 'linear-gradient(180deg, rgba(18,18,40,0.78) 0%, rgba(56,116,168,0.38) 50%, rgba(18,18,40,0.78) 100%)',
  },
  {
    id: 'guidelines',
    desktop: '/assets/environments/pexels_fushimi_inari_night.webp',
    mobile: '/assets/backgrounds/pexels_tokyo_torii_portrait-mobile.webp',
    tint: 'linear-gradient(180deg, rgba(18,18,40,0.76) 0%, rgba(98,42,102,0.44) 50%, rgba(18,18,40,0.8) 100%)',
  },
  {
    id: 'timeline',
    desktop: '/assets/backgrounds/pexels_blood_moon_trees.webp',
    mobile: '/assets/backgrounds/pexels_blood_moon_trees-mobile.webp',
    tint: 'linear-gradient(180deg, rgba(18,18,40,0.75) 0%, rgba(142,68,128,0.42) 50%, rgba(18,18,40,0.8) 100%)',
  },
  {
    id: 'sponsors',
    desktop: '/assets/environments/pexels_sakura_lantern_night.webp',
    mobile: '/assets/environments/pexels_sakura_lantern_night-mobile.webp',
    tint: 'linear-gradient(180deg, rgba(18,18,40,0.78) 0%, rgba(118,52,112,0.45) 50%, rgba(18,18,40,0.82) 100%)',
  },
];

export const DreamyExperience: React.FC<DreamyExperienceProps> = ({ onOpenPartner }) => {
  const [activeSection, setActiveSection] = useState('home');
  const [activeBgIdx, setActiveBgIdx] = useState(0);
  const [selectedDomainIdx, setSelectedDomainIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenu, setMobileMenu] = useState(false);

  const progressRef = useRef<HTMLDivElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerProgressBar(progressRef.current);
    return () => registerProgressBar(null);
  }, []);

  useGSAP(
    () => {
      SECTIONS.forEach((sec, idx) => {
        const el = document.getElementById(sec.id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 50%',
          end: 'bottom 50%',
          onEnter: () => {
            setActiveSection(sec.id);
            setActiveBgIdx(Math.min(idx, SECTION_BACKDROPS.length - 1));
          },
          onEnterBack: () => {
            setActiveSection(sec.id);
            setActiveBgIdx(Math.min(idx, SECTION_BACKDROPS.length - 1));
          },
        });
      });

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.utils.toArray<HTMLElement>('.dream-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.15, y: 36 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              end: 'top 35%',
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    },
    { scope: wrapRef }
  );

  const activeDomain = DOMAINS[selectedDomainIdx];

  return (
    <div ref={wrapRef} className="relative min-h-screen text-[#FDF8FF] dream-text-shadow">
      {/* =========================================================
          PERSISTENT DREAMY CROSSFADING ANIME ENVIRONMENT STAGE
          ========================================================= */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {SECTION_BACKDROPS.map((bg, idx) => {
          const isActive = idx === activeBgIdx;
          return (
            <div
              key={bg.id}
              className={`absolute inset-0 transition-all duration-1000 ease-out ${
                isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
              }`}
            >
              <ResponsivePicture
                desktopSrc={bg.desktop}
                mobileSrc={bg.mobile}
                alt=""
                loading={idx === 0 ? 'eager' : 'lazy'}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover saturate-110 brightness-90"
              />
              <div className="absolute inset-0" style={{ background: bg.tint }} />
            </div>
          );
        })}

        {/* Soft Atmospheric Twilight Haze */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 25%, rgba(249,168,212,0.18) 0%, rgba(196,181,253,0.12) 38%, rgba(18,18,40,0.65) 100%)',
          }}
        />
      </div>

      {/* =========================================================
          TRANSPARENT FLOATING NAVIGATION
          ========================================================= */}
      <header className="fixed top-0 inset-x-0 z-50">
        <div className="h-[2px] w-full bg-white/10 overflow-hidden">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#F9A8D4] via-[#C4B5FD] to-[#7DD3FC]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="max-w-[1440px] mx-auto px-5 sm:px-10 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <GatLogo compact />
            <span className="font-serif-editorial font-bold text-lg tracking-tight">
              GENESIS <span className="italic text-[#F9A8D4]">1.0</span>
            </span>
          </button>

          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7 text-xs tracking-widest uppercase font-display">
            {SECTIONS.filter((s) =>
              ['domains', 'prizes', 'guidelines', 'timeline', 'sponsors', 'faq'].includes(s.id)
            ).map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className={`cursor-pointer transition-opacity pb-1 border-b ${
                    active
                      ? 'opacity-100 border-[#F9A8D4] text-[#F9A8D4]'
                      : 'opacity-75 border-transparent hover:opacity-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenPartner}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/35 bg-white/10 backdrop-blur-sm text-xs font-display font-semibold hover:border-[#F9A8D4] transition-colors cursor-pointer"
            >
              Partner With Us
              <ArrowUpRight className="w-3.5 h-3.5 text-[#F9A8D4]" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/30 bg-white/10 backdrop-blur-sm cursor-pointer"
            >
              {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Transparent Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-[55] lg:hidden bg-[#121228]/90 backdrop-blur-xl pt-20 pb-8 px-6 overflow-y-auto flex flex-col justify-between">
          <div className="divide-y divide-white/15">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setMobileMenu(false);
                  scrollToSection(s.id);
                }}
                className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="font-serif-editorial text-xl">{s.label}</span>
                <span className="font-mono-tech text-xs text-[#F9A8D4]">{s.num}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenu(false);
              onOpenPartner();
            }}
            className="btn-dream-primary w-full mt-6"
          >
            Partner With Us
          </button>
        </div>
      )}

      {/* =========================================================
          01. HOME — OVERSIZED EDITORIAL + INTEGRATED ANIME ART
          ========================================================= */}
      <section
        id="home"
        className="relative z-10 min-h-[100svh] flex items-center px-5 sm:px-10 max-w-[1440px] mx-auto pt-20 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="hidden xl:block tategaki font-jp-brush text-xl tracking-[0.48em] text-[#F9A8D4]/80 absolute left-8 top-1/2 -translate-y-1/2"
        >
          創世プロトコル
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full lg:pl-12">
          <div className="lg:col-span-7 space-y-6">
            <GatLogo />
            <div className="font-jp-brush text-2xl sm:text-3xl tracking-[0.2em] text-[#F9A8D4]">
              創世プロトコル
            </div>
            <h1 className="font-serif-editorial font-bold text-6xl sm:text-8xl lg:text-9xl tracking-tight leading-[0.9]">
              GENESIS{' '}
              <span className="italic font-normal bg-gradient-to-r from-[#F9A8D4] via-[#C4B5FD] to-[#7DD3FC] bg-clip-text text-transparent">
                1.0
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-soft)] max-w-md">
              A 36-hour engineering hackathon across five domains.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => scrollToSection('domains')}
                className="btn-dream-primary"
              >
                Explore Domains
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className="btn-dream-ghost"
              >
                <Clock className="w-4 h-4 text-[#F9A8D4]" />
                Registration · Coming Soon
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-[360px] sm:h-[480px] lg:h-[600px] flex items-end justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-x-[12%] bottom-[8%] h-[68%] rounded-full blur-3xl opacity-35"
              style={{
                background:
                  'radial-gradient(circle, rgba(249,168,212,0.75) 0%, rgba(196,181,253,0.45) 55%, transparent 100%)',
              }}
            />
            <ResponsivePicture
              desktopSrc="/assets/anime/male_aoto_shine.webp"
              mobileSrc="/assets/anime/male_aoto_shine-mobile.webp"
              alt="Anime character integrated into twilight atmosphere"
              loading="eager"
              fetchPriority="high"
              className="relative z-10 w-full h-full character-alive"
              imgClassName="w-full h-full object-contain object-bottom character-feather-mask"
            />
          </div>
        </div>
      </section>

      {/* =========================================================
          02. DOMAINS — BORDERLESS TRANSLUCENT TRACK EXPLORER
          ========================================================= */}
      <section
        id="domains"
        className="dream-reveal relative z-10 min-h-[100svh] flex flex-col justify-center px-5 sm:px-10 max-w-[1440px] mx-auto py-24 border-t border-[var(--hairline)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
                02 · DOMAINS
              </div>
              <h2 className="font-serif-editorial font-bold text-4xl sm:text-6xl mt-1">
                Five Tracks
              </h2>
            </div>

            <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
              {DOMAINS.map((d, idx) => {
                const selected = idx === selectedDomainIdx;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDomainIdx(idx)}
                    className="w-full py-4 flex items-center justify-between text-left cursor-pointer group"
                  >
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-mono-tech text-xs ${
                          selected ? 'text-[#F9A8D4]' : 'opacity-50'
                        }`}
                      >
                        {d.index}
                      </span>
                      <span className="font-serif-editorial font-semibold text-xl sm:text-2xl group-hover:translate-x-1 transition-transform">
                        {d.title}
                      </span>
                    </div>
                    <span className="font-jp-brush text-sm text-[#7DD3FC]">{d.jpTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-white/20">
              <ResponsivePicture
                key={activeDomain.id}
                desktopSrc={activeDomain.desktopImg}
                mobileSrc={activeDomain.mobileImg}
                alt={activeDomain.imgAlt}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(18,18,40,0.08) 0%, rgba(18,18,40,0.82) 100%)',
                }}
              />
              <div className="absolute bottom-5 left-6 right-6">
                <div className="font-jp-brush text-lg text-[#F9A8D4]">
                  {activeDomain.index} · {activeDomain.jpTitle}
                </div>
                <h3 className="font-serif-editorial font-bold text-3xl sm:text-5xl mt-1">
                  {activeDomain.title}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--text-soft)]">
              <p>{activeDomain.summary}</p>
              <div className="flex flex-wrap gap-3 font-mono-tech text-xs text-[#7DD3FC]">
                {activeDomain.focusAreas.map((f) => (
                  <span key={f}>· {f}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          03. PRIZES — ₹60,000 AIRY TYPOGRAPHIC LEDGER
          ========================================================= */}
      <section
        id="prizes"
        className="dream-reveal relative z-10 py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--hairline)]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
              03 · PRIZES
            </div>
            <h2 className="font-serif-editorial font-bold text-4xl sm:text-6xl mt-1">
              ₹60,000 Prize Pool
            </h2>
          </div>
          <div className="font-mono-tech text-sm text-[#7DD3FC]">
            ₹25,000 + ₹15,000 + ₹10,000 + ₹5,000 + ₹5,000
          </div>
        </div>

        <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline-strong)]">
          {PRIZES_60K.map((p) => (
            <div
              key={p.rank}
              className="py-6 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline"
            >
              <span className="sm:col-span-2 font-mono-tech text-xs text-[#F9A8D4]">{p.rank}</span>
              <h3 className="sm:col-span-4 font-serif-editorial font-semibold text-xl sm:text-2xl">
                {p.title}
              </h3>
              <span className="sm:col-span-3 font-mono-tech text-3xl sm:text-4xl font-bold bg-gradient-to-r from-[#F9A8D4] to-[#7DD3FC] bg-clip-text text-transparent">
                {p.amount}
              </span>
              <span className="sm:col-span-3 text-sm text-[var(--text-soft)]">{p.note}</span>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          04. GUIDELINES
          ========================================================= */}
      <section
        id="guidelines"
        className="dream-reveal relative z-10 py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--hairline)] grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-4 space-y-2">
          <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
            04 · GUIDELINES
          </div>
          <h2 className="font-serif-editorial font-bold text-4xl sm:text-5xl">Rules</h2>
        </div>

        <div className="lg:col-span-8 divide-y divide-[var(--hairline)] border-t border-[var(--hairline-strong)]">
          {GUIDELINES.map((g) => (
            <div key={g.num} className="py-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
              <span className="font-mono-tech text-sm text-[#7DD3FC] shrink-0">{g.num}</span>
              <div>
                <h3 className="font-serif-editorial font-semibold text-xl">{g.title}</h3>
                <p className="text-sm text-[var(--text-soft)] mt-1">{g.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          05. TIMELINE — COMING SOON
          ========================================================= */}
      <section
        id="timeline"
        className="dream-reveal relative z-10 py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--hairline)]"
      >
        <div className="space-y-2 max-w-xl">
          <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
            05 · TIMELINE
          </div>
          <h2 className="font-serif-editorial font-bold text-4xl sm:text-6xl">Coming Soon</h2>
          <p className="text-sm text-[var(--text-soft)]">
            Full 36-hour sprint schedule and round milestones will be announced soon.
          </p>
        </div>
      </section>

      {/* =========================================================
          06. SPONSORS
          ========================================================= */}
      <section
        id="sponsors"
        className="dream-reveal relative z-10 py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--hairline)]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
              06 · SPONSORS
            </div>
            <h2 className="font-serif-editorial font-bold text-4xl sm:text-5xl mt-1">
              Partner With Us
            </h2>
          </div>
          <button type="button" onClick={onOpenPartner} className="btn-dream-primary shrink-0">
            <Handshake className="w-4 h-4" />
            Partner With Us
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-b border-[var(--hairline)] py-8">
          {SPONSOR_TIERS.map((s) => (
            <div key={s.tier} className="space-y-2">
              <span className="font-mono-tech text-xs text-[#7DD3FC]">{s.tier}</span>
              <h3 className="font-serif-editorial font-bold text-2xl">{s.slots}</h3>
              <p className="text-sm text-[var(--text-soft)]">{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          07. JURY — COMING SOON & 08. ORGANIZERS
          ========================================================= */}
      <section
        id="jury"
        className="dream-reveal relative z-10 py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--hairline)] grid grid-cols-1 md:grid-cols-2 gap-12"
      >
        <div className="space-y-3">
          <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
            07 · JURY
          </div>
          <h2 className="font-serif-editorial font-bold text-4xl sm:text-5xl">Coming Soon</h2>
          <p className="text-sm text-[var(--text-soft)] max-w-md">
            Industry jury panel and domain mentors will be announced soon.
          </p>
        </div>

        <div id="organizers" className="space-y-4">
          <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
            08 · ORGANIZERS
          </div>
          <h2 className="font-serif-editorial font-bold text-4xl sm:text-5xl">Host Campus</h2>
          <div className="pt-1">
            <GatLogo compact />
          </div>
          <p className="text-sm text-[var(--text-soft)]">
            Global Academy of Technology — Autonomous Institute, Affiliated to VTU.
          </p>
          <a
            href="mailto:partners@genesis-hackathon.org"
            className="inline-flex items-center gap-2 font-mono-tech text-xs text-[#7DD3FC] underline underline-offset-4"
          >
            <Mail className="w-3.5 h-3.5" />
            partners@genesis-hackathon.org
          </a>
        </div>
      </section>

      {/* =========================================================
          09. FAQ & REGISTRATION (COMING SOON)
          ========================================================= */}
      <section
        id="faq"
        className="dream-reveal relative z-10 py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--hairline)] grid grid-cols-1 lg:grid-cols-12 gap-12"
      >
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="font-mono-tech text-xs text-[#F9A8D4] tracking-[0.22em]">
              09 · FAQ
            </div>
            <h2 className="font-serif-editorial font-bold text-4xl sm:text-5xl mt-1">Questions</h2>
          </div>

          <div className="pt-6 border-t border-[var(--hairline)] space-y-2">
            <div className="font-mono-tech text-xs text-[#7DD3FC] tracking-[0.22em]">
              REGISTRATION
            </div>
            <div className="font-serif-editorial font-bold text-3xl">Coming Soon</div>
          </div>
        </div>

        <div className="lg:col-span-7 divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left text-base font-display font-bold hover:text-[#F9A8D4] cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#F9A8D4] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && <p className="pb-4 text-sm text-[var(--text-soft)]">{item.answer}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="relative z-10 border-t border-[var(--hairline)] py-8 px-5 sm:px-10 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono-tech text-[var(--text-muted)]">
        <span>GENESIS 1.0 · GLOBAL ACADEMY OF TECHNOLOGY</span>
        <span>REGISTRATION · COMING SOON</span>
      </footer>
    </div>
  );
};
