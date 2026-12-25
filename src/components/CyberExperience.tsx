import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  Clock,
  Handshake,
  Mail,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { DOMAINS, FAQ_ITEMS, GUIDELINES, SPONSOR_TIERS } from '../data/genesisData';
import { registerProgressBar } from '../state/scrollStore';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { ResponsivePicture } from './ResponsivePicture';
import { GatLogo } from './GatLogo';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface CyberExperienceProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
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
  { id: 'registration', num: '10', label: 'Registration' },
];

const PRIZES_60K = [
  { rank: '01', title: '1st Place', amount: '₹25,000', note: 'Grand Champion' },
  { rank: '02', title: '2nd Place', amount: '₹15,000', note: 'First Runner-Up' },
  { rank: '03', title: '3rd Place', amount: '₹10,000', note: 'Second Runner-Up' },
  { rank: '04', title: 'Category Award I', amount: '₹5,000', note: 'Best Social Impact' },
  { rank: '05', title: 'Category Award II', amount: '₹5,000', note: 'Best UI/UX & Open Innovation' },
];

export const CyberExperience: React.FC<CyberExperienceProps> = ({
  theme,
  onToggleTheme,
  onOpenPartner,
}) => {
  const [activeSection, setActiveSection] = useState('home');
  const [selectedDomainIdx, setSelectedDomainIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenu, setMobileMenu] = useState(false);

  const progressRef = useRef<HTMLDivElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerProgressBar(progressRef.current);
    return () => registerProgressBar(null);
  }, []);

  useGSAP(
    () => {
      SECTIONS.forEach((sec) => {
        const el = document.getElementById(sec.id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 48%',
          end: 'bottom 48%',
          onEnter: () => setActiveSection(sec.id),
          onEnterBack: () => setActiveSection(sec.id),
        });
      });

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      gsap.utils.toArray<HTMLElement>('.cyber-reveal').forEach((block) => {
        gsap.fromTo(
          block,
          { opacity: 0.12, y: 44 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: block,
              start: 'top 90%',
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

  const navigateTo = (id: string) => {
    setMobileMenu(false);
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !curtainRef.current) {
      scrollToSection(id);
      return;
    }
    const tl = gsap.timeline();
    tl.fromTo(
      curtainRef.current,
      { scaleY: 0, transformOrigin: 'bottom center' },
      { scaleY: 1, duration: 0.22, ease: 'power3.in' }
    )
      .call(() => scrollToSection(id, true))
      .to(curtainRef.current, {
        scaleY: 0,
        transformOrigin: 'top center',
        duration: 0.3,
        ease: 'power3.out',
      });
  };

  const activeDomain = DOMAINS[selectedDomainIdx];
  const isDark = theme === 'dark';

  return (
    <div ref={wrapRef} className="relative z-10">
      {/* Cinematic Curtain Transition */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="fixed inset-0 z-[70] pointer-events-none bg-gradient-to-b from-[#03060E] via-[#0D1E4D] to-[#03060E]"
        style={{ transform: 'scaleY(0)' }}
      />

      {/* =========================================================
          TOP NAVIGATION BAR
          ========================================================= */}
      <header className="fixed top-0 inset-x-0 z-50">
        <div className="h-[2.5px] w-full bg-[var(--border-hairline)] overflow-hidden">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#2346FF] via-[#06B6D4] to-[#2EE8DF]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="backdrop-blur-md bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="flex items-center gap-3 cursor-pointer shrink-0"
            >
              <GatLogo compact />
              <span className="font-display font-bold text-base tracking-tight">
                GENESIS <span className="text-[var(--accent-aqua)] font-mono-tech">1.0</span>
              </span>
            </button>

            <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-6 font-mono-tech text-xs">
              {SECTIONS.filter((s) =>
                ['domains', 'prizes', 'guidelines', 'timeline', 'sponsors', 'organizers', 'faq'].includes(s.id)
              ).map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`cursor-pointer transition-opacity ${
                      isActive ? 'text-[var(--accent-aqua)] opacity-100' : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {item.label.toUpperCase()}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center gap-1.5 px-2.5 h-9 border border-[var(--border-hairline)] font-mono-tech text-[11px] rounded-sm cursor-pointer hover:border-[var(--accent-aqua)]"
              >
                {isDark ? <Sun className="w-3.5 h-3.5 text-[#2EE8DF]" /> : <Moon className="w-3.5 h-3.5 text-[#2346FF]" />}
                <span className="hidden sm:inline">{isDark ? 'LIGHT' : 'DARK'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenPartner}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 h-9 bg-gradient-to-r from-[#2EE8DF] to-[#2346FF] text-[#03060E] font-display font-bold text-xs rounded-sm cursor-pointer hover:brightness-110"
              >
                Partner With Us
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMobileMenu((v) => !v)}
                aria-label="Toggle menu"
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 border border-[var(--border-hairline)] rounded-sm cursor-pointer"
              >
                {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-[55] lg:hidden bg-[var(--bg-void)] pt-20 pb-8 px-6 overflow-y-auto flex flex-col justify-between">
          <div className="divide-y divide-[var(--border-hairline)]">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => navigateTo(s.id)}
                className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
              >
                <span className="font-display font-bold text-lg">{s.label}</span>
                <span className="font-mono-tech text-xs text-[var(--accent-aqua)]">{s.num}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenu(false);
              onOpenPartner();
            }}
            className="w-full py-3 bg-gradient-to-r from-[#2EE8DF] to-[#2346FF] text-[#03060E] font-display font-bold text-sm rounded-sm mt-6"
          >
            Partner With Us
          </button>
        </div>
      )}

      {/* Right-Edge Chapter Rail */}
      <aside
        aria-label="Section Chapters"
        className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-2.5"
      >
        {SECTIONS.map((s) => {
          const active = activeSection === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => navigateTo(s.id)}
              aria-label={`Jump to ${s.label}`}
              className="group flex items-center justify-end gap-2 h-4 cursor-pointer"
            >
              <span
                className={`font-mono-tech text-[10px] transition-opacity ${
                  active ? 'opacity-100 text-[var(--accent-aqua)]' : 'opacity-0 group-hover:opacity-80'
                }`}
              >
                {s.num} {s.label.toUpperCase()}
              </span>
              <span
                className="block rounded-full transition-all"
                style={{
                  width: active ? '20px' : '6px',
                  height: '4px',
                  background: active ? 'var(--accent-aqua)' : 'var(--border-hairline)',
                }}
              />
            </button>
          );
        })}
      </aside>

      {/* =========================================================
          01. HOMEPAGE — INTEGRATED ANIME CHARACTER + GAT CREST
          ========================================================= */}
      <section
        id="home"
        className="relative min-h-[100svh] flex items-center px-5 sm:px-10 max-w-[1440px] mx-auto pt-20 overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full">
          <div className="lg:col-span-7 space-y-6">
            <GatLogo />
            <div className="font-jp-brush text-2xl sm:text-3xl tracking-[0.22em] text-[var(--accent-aqua)]">
              創世プロトコル
            </div>
            <h1 className="font-display font-bold text-5xl sm:text-8xl tracking-tight leading-[0.95]">
              GENESIS <span className="text-[var(--accent-aqua)] font-mono-tech">1.0</span>
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-lg">
              A 36-hour engineering hackathon across five domains.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateTo('domains')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#2EE8DF] to-[#2346FF] text-[#03060E] font-display font-bold text-sm rounded-sm cursor-pointer hover:brightness-110"
              >
                Explore Domains
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('registration')}
                className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--border-strong)] font-mono-tech text-xs rounded-sm cursor-pointer hover:border-[var(--accent-aqua)]"
              >
                <Clock className="w-3.5 h-3.5 text-[var(--accent-aqua)]" />
                REGISTRATION · COMING SOON
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative h-[360px] sm:h-[480px] lg:h-[600px] flex items-end justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-x-[12%] bottom-[8%] h-[68%] rounded-full blur-3xl opacity-30"
              style={{ background: 'radial-gradient(circle, #2EE8DF 0%, #2346FF 65%, transparent 100%)' }}
            />
            <ResponsivePicture
              desktopSrc="/assets/anime/male_aoto_shine.webp"
              mobileSrc="/assets/anime/male_aoto_shine-mobile.webp"
              alt="Anime character illustration"
              loading="eager"
              fetchPriority="high"
              className="relative z-10 w-full h-full character-alive"
              imgClassName="w-full h-full object-contain object-bottom character-feather-mask"
            />
          </div>
        </div>
      </section>

      {/* =========================================================
          02. DOMAINS — ASYMMETRIC ENVIRONMENT TRACK STAGE
          ========================================================= */}
      <section
        id="domains"
        className="cyber-reveal relative min-h-[100svh] flex flex-col justify-center px-5 sm:px-10 max-w-[1440px] mx-auto py-24 border-t border-[var(--border-hairline)]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
                02 · DOMAINS
              </div>
              <h2 className="font-display font-bold text-4xl sm:text-5xl mt-1">Five Tracks</h2>
            </div>

            <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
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
                          selected ? 'text-[var(--accent-aqua)]' : 'opacity-50'
                        }`}
                      >
                        {d.index}
                      </span>
                      <span className="font-display font-bold text-xl sm:text-2xl group-hover:translate-x-1 transition-transform">
                        {d.title}
                      </span>
                    </div>
                    <span className="font-jp-brush text-sm text-[var(--accent-aqua)]">{d.jpTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--border-hairline)]">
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
                    'linear-gradient(180deg, rgba(3,6,14,0.15) 0%, rgba(3,6,14,0.88) 100%)',
                }}
              />
              <div className="absolute bottom-5 left-5 right-5 text-[#EAF6FF]">
                <div className="font-mono-tech text-xs text-[#2EE8DF]">
                  TRACK {activeDomain.index} · {activeDomain.jpTitle}
                </div>
                <h3 className="font-display font-bold text-3xl sm:text-4xl mt-1">
                  {activeDomain.title}
                </h3>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[var(--text-secondary)]">
              <p>{activeDomain.summary}</p>
              <div className="flex flex-wrap gap-3 font-mono-tech text-xs text-[var(--accent-aqua)]">
                {activeDomain.focusAreas.map((f) => (
                  <span key={f}>· {f}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          03. PRIZES — ₹60,000 POOL
          ========================================================= */}
      <section
        id="prizes"
        className="cyber-reveal relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--border-hairline)]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
              03 · PRIZES
            </div>
            <h2 className="font-display font-bold text-4xl sm:text-6xl mt-1">₹60,000 Prize Pool</h2>
          </div>
          <div className="font-mono-tech text-sm text-[var(--accent-aqua)]">
            ₹25,000 + ₹15,000 + ₹10,000 + ₹5,000 + ₹5,000
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-strong)]">
          {PRIZES_60K.map((p) => (
            <div
              key={p.rank}
              className="py-6 sm:py-8 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline"
            >
              <span className="sm:col-span-2 font-mono-tech text-xs text-[var(--accent-aqua)]">
                {p.rank}
              </span>
              <h3 className="sm:col-span-4 font-display font-bold text-xl sm:text-2xl">{p.title}</h3>
              <span className="sm:col-span-3 font-mono-tech text-3xl sm:text-4xl font-bold text-[var(--accent-aqua)]">
                {p.amount}
              </span>
              <span className="sm:col-span-3 text-sm text-[var(--text-secondary)]">{p.note}</span>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          04. GUIDELINES
          ========================================================= */}
      <section
        id="guidelines"
        className="cyber-reveal relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--border-hairline)] grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-4 space-y-2">
          <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
            04 · GUIDELINES
          </div>
          <h2 className="font-display font-bold text-4xl sm:text-5xl">Rules</h2>
        </div>

        <div className="lg:col-span-8 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-strong)]">
          {GUIDELINES.map((g) => (
            <div key={g.num} className="py-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
              <span className="font-mono-tech text-sm text-[var(--accent-aqua)] shrink-0">{g.num}</span>
              <div>
                <h3 className="font-display font-bold text-xl">{g.title}</h3>
                <p className="text-sm text-[var(--text-secondary)] mt-1">{g.detail}</p>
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
        className="cyber-reveal relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--border-hairline)] flex flex-col md:flex-row md:items-end justify-between gap-8"
      >
        <div className="space-y-2">
          <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
            05 · TIMELINE
          </div>
          <h2 className="font-display font-bold text-4xl sm:text-6xl">Coming Soon</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            Full 36-hour sprint schedule and round milestones will be announced soon.
          </p>
        </div>
      </section>

      {/* =========================================================
          06. SPONSORS
          ========================================================= */}
      <section
        id="sponsors"
        className="cyber-reveal relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--border-hairline)]"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
              06 · SPONSORS
            </div>
            <h2 className="font-display font-bold text-4xl sm:text-5xl mt-1">Partner With Us</h2>
          </div>
          <button
            type="button"
            onClick={onOpenPartner}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#2EE8DF] to-[#2346FF] text-[#03060E] font-display font-bold text-sm rounded-sm cursor-pointer hover:brightness-110 shrink-0"
          >
            <Handshake className="w-4 h-4" />
            Partner With Us
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-b border-[var(--border-hairline)] py-8">
          {SPONSOR_TIERS.map((s) => (
            <div key={s.tier} className="space-y-2">
              <span className="font-mono-tech text-xs text-[var(--accent-aqua)]">{s.tier}</span>
              <h3 className="font-display font-bold text-2xl">{s.slots}</h3>
              <p className="text-sm text-[var(--text-secondary)]">{s.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================================
          07. JURY — COMING SOON & 08. ORGANIZERS
          ========================================================= */}
      <section
        id="jury"
        className="cyber-reveal relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--border-hairline)] grid grid-cols-1 md:grid-cols-2 gap-12"
      >
        <div className="space-y-3">
          <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
            07 · JURY
          </div>
          <h2 className="font-display font-bold text-4xl sm:text-5xl">Coming Soon</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md">
            Industry jury panel and domain mentors will be announced soon.
          </p>
        </div>

        <div id="organizers" className="space-y-4">
          <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
            08 · ORGANIZERS
          </div>
          <h2 className="font-display font-bold text-4xl sm:text-5xl">Host Campus</h2>
          <div className="pt-1">
            <GatLogo compact />
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Global Academy of Technology — Autonomous Institute, Affiliated to VTU.
          </p>
          <a
            href="mailto:partners@genesis-hackathon.org"
            className="inline-flex items-center gap-2 font-mono-tech text-xs text-[var(--accent-aqua)] underline underline-offset-4"
          >
            <Mail className="w-3.5 h-3.5" />
            partners@genesis-hackathon.org
          </a>
        </div>
      </section>

      {/* =========================================================
          09. FAQ & 10. REGISTRATION (COMING SOON)
          ========================================================= */}
      <section
        id="faq"
        className="cyber-reveal relative py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[var(--border-hairline)] grid grid-cols-1 lg:grid-cols-12 gap-12"
      >
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
              09 · FAQ
            </div>
            <h2 className="font-display font-bold text-4xl sm:text-5xl mt-1">Questions</h2>
          </div>

          <div id="registration" className="pt-6 border-t border-[var(--border-hairline)] space-y-2">
            <div className="font-mono-tech text-xs text-[var(--accent-aqua)] tracking-widest">
              10 · REGISTRATION
            </div>
            <div className="font-display font-bold text-3xl">Coming Soon</div>
          </div>
        </div>

        <div className="lg:col-span-7 divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left text-base font-display font-bold hover:text-[var(--accent-aqua)] cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--accent-aqua)] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && <p className="pb-4 text-sm text-[var(--text-secondary)]">{item.answer}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[var(--border-hairline)] py-8 px-5 sm:px-10 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono-tech text-[var(--text-secondary)]">
        <span>GENESIS 1.0 · GLOBAL ACADEMY OF TECHNOLOGY</span>
        <span>REGISTRATION · COMING SOON</span>
      </footer>
    </div>
  );
};
