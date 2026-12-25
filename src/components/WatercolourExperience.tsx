import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, ChevronDown, Instagram, Mail, MapPin, Menu, Moon, Sun, Users, X } from 'lucide-react';
import { DOMAINS, FAQ_ITEMS, GUIDELINES, SPONSOR_TIERS } from '../data/genesisData';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { registerProgressBar } from '../state/scrollStore';
import { JapaneseClockTimeline } from './JapaneseClockTimeline';
import { JapaneseLantern } from './JapaneseLantern';
import { JapaneseScrollRope } from './JapaneseScrollRope';
import { RegisterModal } from './RegisterModal';
import { TeamDashboard } from './TeamDashboard';
import { WatercolourCanvasEffects } from './WatercolourCanvasEffects';

gsap.registerPlugin(ScrollTrigger);

interface WatercolourExperienceProps {
  onOpenPartner: () => void;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'domains', label: 'Domains' },
  { id: 'prizes', label: 'Prizes' },
  { id: 'guidelines', label: 'Guidelines' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'faq', label: 'FAQ' },
  { id: 'jury', label: 'Jury' },
  { id: 'organizers', label: 'Organizers' },
];

const PRIZE_BREAKDOWN = [
  { rank: 'First Prize', amount: '₹25,000', note: 'Overall Champion' },
  { rank: 'Second Prize', amount: '₹15,000', note: 'First Runner-Up' },
  { rank: 'Third Prize', amount: '₹10,000', note: 'Second Runner-Up' },
  { rank: 'Category Award', amount: '₹5,000', note: 'Best Social Impact' },
  { rank: 'Category Award', amount: '₹5,000', note: 'Best UI/UX or Open Innovation' },
];

const HERO_LETTERS = 'GENESIS'.split('');

export function WatercolourExperience({ onOpenPartner }: WatercolourExperienceProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);

  const [selectedDomain, setSelectedDomain] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [activeNav, setActiveNav] = useState('home');
  const [navScrolled, setNavScrolled] = useState(false);
  const [inkBanner, setInkBanner] = useState<{ label: string; key: number } | null>(null);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    registerProgressBar(progressRef.current);
    return () => registerProgressBar(null);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) {
      if (curtainRef.current) curtainRef.current.style.display = 'none';
      return;
    }

    const isMobile = window.innerWidth < 768;

    const ctx = gsap.context(() => {
      // Ensure Hollow Purple, clash flash, and void rings are completely hidden until Blue + Red combine
      gsap.set('[data-hollow-purple], [data-void-ring]', { autoAlpha: 0, scale: 0, force3D: true });
      gsap.set('[data-clash-flash]', { autoAlpha: 0 });

      // 1. Gojo Signature Move: Smooth GPU-optimized timeline on phones, full choreography on laptop
      const openTl = gsap.timeline({ defaults: { ease: 'power2.out' } });

      openTl.fromTo(
        '[data-sorcerer-bg]',
        { autoAlpha: 0, scale: isMobile ? 1.02 : 1.06 },
        { autoAlpha: 1, scale: 1, duration: isMobile ? 0.65 : 1.0, ease: 'power2.out', force3D: true },
        0
      );

      // Show joined GAT + 25 Next Years crest & GENESIS 1.0 early while orbs swirl smoothly inward
      openTl.fromTo(
        '[data-join-left]',
        { autoAlpha: 0, x: isMobile ? -28 : -55, scale: 0.94 },
        { autoAlpha: 1, x: 0, scale: 1, duration: isMobile ? 0.6 : 0.85, ease: 'power3.out', force3D: true },
        0.15
      );
      openTl.fromTo(
        '[data-join-right]',
        { autoAlpha: 0, x: isMobile ? 28 : 55, scale: 0.94 },
        { autoAlpha: 1, x: 0, scale: 1, duration: isMobile ? 0.6 : 0.85, ease: 'power3.out', force3D: true },
        0.15
      );
      openTl.fromTo(
        '[data-join-divider]',
        { scaleY: 0, autoAlpha: 0 },
        { scaleY: 1, autoAlpha: 1, duration: 0.45, ease: 'power2.out' },
        0.45
      );
      openTl.fromTo(
        '[data-curtain-char]',
        isMobile
          ? { autoAlpha: 0, y: 10 }
          : { autoAlpha: 0, y: 16, scale: 1.12, filter: 'blur(4px)' },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          ...(isMobile ? {} : { filter: 'blur(0px)' }),
          duration: isMobile ? 0.3 : 0.4,
          stagger: isMobile ? 0.035 : 0.05,
          ease: 'power3.out',
          force3D: true,
        },
        0.3
      );
      openTl.fromTo(
        '[data-curtain-side]',
        { autoAlpha: 0, x: -10 },
        { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power2.out' },
        0.65
      );

      // Small Blue & Red swirl smoothly inward
      const orbDur = isMobile ? 0.55 : 0.75;
      const clashAt = isMobile ? 1.55 : 2.14;

      openTl.fromTo(
        '[data-orb-blue]',
        { autoAlpha: 0, x: '-36vw', scale: 0.24 },
        { autoAlpha: 1, x: '-20vw', scale: 0.52, duration: orbDur, ease: 'power2.out', force3D: true },
        0.12
      );
      openTl.fromTo(
        '[data-orb-red]',
        { autoAlpha: 0, x: '36vw', scale: 0.24 },
        { autoAlpha: 1, x: '20vw', scale: 0.52, duration: orbDur, ease: 'power2.out', force3D: true },
        0.12
      );

      openTl.to(
        '[data-swirl-orbit]',
        { rotation: isMobile ? 360 : 540, duration: isMobile ? 1.4 : 1.95, ease: 'power2.inOut', force3D: true },
        0.16
      );
      openTl.to(
        '[data-orb-blue], [data-orb-red]',
        { x: 0, scale: 0.85, duration: isMobile ? 1.0 : 1.45, ease: 'power2.in', force3D: true },
        isMobile ? 0.55 : 0.7
      );

      // Instant BURST right when Blue & Red clash
      openTl.to(
        '[data-orb-blue], [data-orb-red]',
        { autoAlpha: 0, scale: 0.1, duration: 0.1 },
        clashAt - 0.02
      );
      openTl.fromTo(
        '[data-clash-flash]',
        { autoAlpha: 0 },
        { autoAlpha: isMobile ? 0.65 : 0.9, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.out', immediateRender: false },
        clashAt
      );
      openTl.fromTo(
        '[data-void-ring]',
        { autoAlpha: 0.9, scale: 0.2 },
        { autoAlpha: 0, scale: isMobile ? 4.2 : 6, duration: 0.85, stagger: 0.1, ease: 'power2.out', immediateRender: false, force3D: true },
        clashAt
      );
      openTl.fromTo(
        '[data-hollow-purple]',
        { autoAlpha: 1, scale: 0.22 },
        { scale: isMobile ? 10 : 20, autoAlpha: 0, duration: isMobile ? 0.75 : 0.95, ease: 'power3.in', immediateRender: false, force3D: true },
        clashAt
      );

      if (curtainRef.current) {
        openTl.to(
          '[data-sorcerer-bg], [data-join-wrap], [data-curtain-char], [data-curtain-side]',
          { autoAlpha: 0, duration: 0.45, ease: 'power2.inOut' },
          clashAt + 0.1
        );
        openTl.to(
          curtainRef.current,
          {
            autoAlpha: 0,
            duration: 0.5,
            ease: 'power2.inOut',
            onComplete: () => {
              if (curtainRef.current) curtainRef.current.style.display = 'none';
            },
          },
          clashAt + 0.25
        );
      }

      openTl.fromTo(
        '[data-hero-logo]',
        { autoAlpha: 0, scale: 0.92, y: 12 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 0.8, ease: 'power2.out' },
        '-=0.85'
      );

      gsap.to('[data-hero-seal]', {
        rotation: 360,
        duration: 42,
        repeat: -1,
        ease: 'none',
      });

      openTl.fromTo(
        '[data-hero-bg]',
        { scale: 1.14, filter: 'brightness(0.72)' },
        { scale: 1, filter: 'brightness(1)', duration: 1.5, ease: 'power2.out' },
        '-=0.65'
      );

      openTl.fromTo(
        '[data-hero-char]',
        { autoAlpha: 0, y: 30, scale: 1.32, filter: 'blur(6px)' },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          filter: 'blur(0px)',
          duration: 0.55,
          stagger: 0.07,
          ease: 'back.out(1.3)',
        },
        '-=1.05'
      );

      openTl.fromTo(
        '[data-hero-side]',
        { autoAlpha: 0, x: -28 },
        { autoAlpha: 1, x: 0, duration: 0.75, ease: 'power3.out' },
        '-=0.55'
      );

      openTl.fromTo(
        '[data-hero-stagger]',
        { autoAlpha: 0, y: 30 },
        { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.14 },
        '-=0.45'
      );

      // 2. Magical scroll-linked colour-blend aura shifting across worlds
      if (auraRef.current) {
        const auraTl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.9,
          },
        });

        auraTl
          .to(auraRef.current, {
            background:
              'radial-gradient(circle at 76% 32%, rgba(244,169,51,0.34) 0%, rgba(217,107,39,0.2) 42%, transparent 74%)',
          })
          .to(auraRef.current, {
            background:
              'radial-gradient(circle at 28% 55%, rgba(214,54,40,0.26) 0%, rgba(244,169,51,0.22) 45%, transparent 76%)',
          })
          .to(auraRef.current, {
            background:
              'radial-gradient(circle at 70% 48%, rgba(22,32,56,0.36) 0%, rgba(217,107,39,0.26) 46%, transparent 76%)',
          })
          .to(auraRef.current, {
            background:
              'radial-gradient(circle at 32% 40%, rgba(14,38,48,0.28) 0%, rgba(214,54,40,0.22) 46%, transparent 78%)',
          });
      }

      // 3. Artwork & depth parallax (tuned for smooth 60fps on both desktop and phone)
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const baseSpeed = Number(el.dataset.parallax || '48');
        const speed = isMobile ? Math.round(baseSpeed * 0.45) : baseSpeed;
        gsap.fromTo(
          el,
          { y: -speed, scale: isMobile ? 1.04 : 1.08 },
          {
            y: speed,
            scale: 1,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: el.closest('section') || el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: isMobile ? 0.5 : 0.75,
            },
          }
        );
      });

      // Subtle foreground depth drift on section content blocks
      gsap.utils.toArray<HTMLElement>('[data-depth-card]').forEach((el) => {
        gsap.fromTo(
          el,
          { y: isMobile ? 14 : 26 },
          {
            y: isMobile ? -10 : -20,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: el.closest('section') || el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      });

      // Floating anime kanji/seal artifacts drifting gently on scroll
      gsap.utils.toArray<HTMLElement>('[data-artifact-float]').forEach((el, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        gsap.fromTo(
          el,
          { y: dir * (isMobile ? 18 : 34), rotation: dir * -6 },
          {
            y: -dir * (isMobile ? 18 : 34),
            rotation: dir * 6,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: el.closest('section') || el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          }
        );
      });

      // Track active section & navbar glass depth on scroll
      NAV_LINKS.forEach((item) => {
        const target = document.getElementById(item.id);
        if (!target) return;
        ScrollTrigger.create({
          trigger: target,
          start: 'top 45%',
          end: 'bottom 45%',
          onEnter: () => setActiveNav(item.id),
          onEnterBack: () => setActiveNav(item.id),
        });
      });

      ScrollTrigger.create({
        trigger: root,
        start: '60px top',
        onEnter: () => setNavScrolled(true),
        onLeaveBack: () => setNavScrolled(false),
      });

      gsap.utils.toArray<HTMLElement>('[data-seam-glow]').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.2, scaleX: 0.88 },
          {
            opacity: 1,
            scaleX: 1.06,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              end: 'bottom 15%',
              scrub: 0.7,
            },
          }
        );
      });

      // 4. 3D Page-to-Page Spatial Arrivals, Perspective Reveals & Staggered 3D Depth
      gsap.utils.toArray<HTMLElement>('main > section:not(#home)').forEach((sec) => {
        gsap.fromTo(
          sec,
          {
            transformPerspective: 1200,
            transformOrigin: 'center top',
            rotateX: isMobile ? 2.5 : 5.5,
            y: isMobile ? 24 : 44,
            scale: 0.965,
            opacity: 0.72,
          },
          {
            transformPerspective: 1200,
            rotateX: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: sec,
              start: 'top 96%',
              end: 'top 36%',
              scrub: 0.65,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('main > section:not(#home) h2').forEach((heading) => {
        gsap.fromTo(
          heading,
          {
            autoAlpha: 0,
            transformPerspective: 900,
            rotateX: isMobile ? 10 : 18,
            y: 30,
          },
          {
            autoAlpha: 1,
            rotateX: 0,
            y: 0,
            duration: 0.85,
            ease: 'power3.out',
            force3D: true,
            scrollTrigger: {
              trigger: heading,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.fromTo(
          el,
          {
            autoAlpha: 0,
            transformPerspective: 1000,
            rotateX: isMobile ? 7 : 12,
            y: 48,
            z: isMobile ? -20 : -45,
            scale: 0.95,
          },
          {
            autoAlpha: 1,
            rotateX: 0,
            y: 0,
            z: 0,
            scale: 1,
            duration: 0.95,
            ease: 'power3.out',
            force3D: true,
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-stagger-group]').forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('[data-stagger-item]');
        if (!items.length) return;
        gsap.fromTo(
          items,
          {
            autoAlpha: 0,
            transformPerspective: 950,
            rotateX: isMobile ? 7 : 13,
            rotateY: isMobile ? 0 : -5,
            y: 38,
            z: isMobile ? -15 : -38,
            scale: 0.94,
          },
          {
            autoAlpha: 1,
            rotateX: 0,
            rotateY: 0,
            y: 0,
            z: 0,
            scale: 1,
            duration: 0.82,
            stagger: 0.09,
            ease: 'power3.out',
            force3D: true,
            scrollTrigger: {
              trigger: group,
              start: 'top 85%',
              once: true,
            },
          }
        );
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const handleNavClick = (id: string) => {
    setMobileMenuOpen(false);
    if (NAV_LINKS.some((n) => n.id === id)) {
      setActiveNav(id);
    }
    const navLabel = NAV_LINKS.find((n) => n.id === id)?.label || id.toUpperCase();
    setInkBanner({ label: navLabel, key: Date.now() });
    window.setTimeout(() => {
      scrollToSection(id);
    }, 180);
    window.setTimeout(() => {
      setInkBanner(null);
    }, 820);
  };

  const handleThemeToggle = (e: MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!doc.startViewTransition || reduced) {
      setTheme(nextTheme);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
    });

    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 680,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  };

  return (
    <div
      ref={rootRef}
      className={`relative min-h-screen w-full overflow-x-clip text-[#FAF4E8] transition-colors duration-500 ${
        isDark ? 'bg-[#04050B]' : 'bg-[#0E2630]'
      }`}
    >
      {/* Page-to-page Sumi-e Ink Drop & Japanese Banner Transition */}
      {inkBanner && (
        <div
          key={inkBanner.key}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[95] flex items-center justify-center overflow-hidden"
        >
          <div
            className="absolute inset-0 bg-[#04050B]"
            style={{ animation: 'inkBannerSweep 0.82s cubic-bezier(0.77, 0, 0.175, 1) forwards' }}
          />
          <div
            className="relative z-10 flex flex-col items-center gap-2 border-y border-[#F4A933]/60 px-10 py-4"
            style={{ animation: 'inkLabelPulse 0.82s ease-out forwards' }}
          >
            <span className="font-sans-clean text-[10px] font-bold uppercase tracking-[0.35em] text-[#F4A933]">
              CODE · CRAFT · GENESIS
            </span>
            <span className="font-jp-brush text-3xl tracking-[0.14em] text-[#FAF4E8] sm:text-5xl">
              {inkBanner.label}
            </span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes inkBannerSweep {
          0% { clip-path: circle(0% at 50% 50%); opacity: 0.98; }
          42% { clip-path: circle(120% at 50% 50%); opacity: 0.98; }
          100% { clip-path: circle(120% at 50% 50%); opacity: 0; }
        }
        @keyframes inkLabelPulse {
          0% { opacity: 0; transform: scale(0.92); }
          35% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.06); }
        }
        @keyframes genesisShimmer {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        /* Dark theme -> Constant polished shiny chrome-silver */
        .genesis-shimmer-dark-theme {
          background-image: linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 28%, #94A3B8 52%, #E2E8F0 74%, #F1F5F9 100%);
          background-size: 100% 100%;
        }
        /* Light theme -> Constant polished gunmetal-silver */
        .genesis-shimmer-light-theme {
          background-image: linear-gradient(180deg, #0F172A 0%, #475569 32%, #CBD5E1 54%, #1E293B 78%, #0F172A 100%);
          background-size: 100% 100%;
          -webkit-text-stroke: 0.6px rgba(255, 255, 255, 0.35);
        }
        @media (min-width: 768px) {
          .genesis-shimmer-dark-theme {
            filter: drop-shadow(0 4px 14px rgba(0, 0, 0, 0.85)) drop-shadow(0 0 18px rgba(226, 232, 240, 0.55));
          }
          .genesis-shimmer-light-theme {
            filter: drop-shadow(0 4px 12px rgba(255, 255, 255, 0.55));
          }
        }
        @media (max-width: 767px) {
          .genesis-shimmer-dark-theme,
          .genesis-shimmer-light-theme {
            animation: none;
            background-size: 100% 100%;
          }
        }
      `}</style>
      {/* Opening Domain Expansion: Sorcerer Hand-Seal + Swirling Blue & Red -> Clash -> Big Hollow Purple */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="hidden pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#050711] px-5"
      >
        {/* Sorcerer signature hand-seal visual */}
        <img
          data-sorcerer-bg
          src="/assets/anime_scenes/sorcerer_void.jpg"
          alt="Blindfolded anime sorcerer performing Hollow Purple hand seal"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(5,7,17,0.25) 0%, rgba(5,7,17,0.72) 68%, #050711 100%)',
          }}
        />

        {/* Swirling Orbit (small Blue & Red) + Clash Flash + Big Hollow Purple + Void Rings */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            data-clash-flash
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#38BDF8]/30 via-[#FAF4E8] to-[#F43F5E]/30 opacity-0"
          />
          <div
            data-swirl-orbit
            className="relative flex items-center justify-center"
          >
            <div
              data-orb-blue
              className="absolute h-20 w-20 rounded-full blur-[2px] sm:h-24 sm:w-24"
              style={{
                background:
                  'radial-gradient(circle, #FAF4E8 0%, #38BDF8 36%, #2563EB 72%, transparent 100%)',
                boxShadow: '0 0 48px rgba(56,189,248,0.95)',
              }}
            />
            <div
              data-orb-red
              className="absolute h-20 w-20 rounded-full blur-[2px] sm:h-24 sm:w-24"
              style={{
                background:
                  'radial-gradient(circle, #FAF4E8 0%, #FB7185 36%, #DC2626 72%, transparent 100%)',
                boxShadow: '0 0 48px rgba(244,63,94,0.95)',
              }}
            />
          </div>
          <div
            data-hollow-purple
            className="absolute h-56 w-56 scale-0 rounded-full opacity-0 blur-sm sm:h-72 sm:w-72"
            style={{
              background:
                'radial-gradient(circle, #FFFFFF 0%, #E879F9 26%, #7C3AED 56%, transparent 74%)',
              boxShadow: '0 0 120px rgba(168,85,247,0.95), 0 0 220px rgba(192,38,211,0.75)',
            }}
          />
          <div
            data-void-ring
            className="absolute h-56 w-56 scale-0 rounded-full border-2 border-[#E879F9]/85 opacity-0 sm:h-72 sm:w-72"
          />
          <div
            data-void-ring
            className="absolute h-56 w-56 scale-0 rounded-full border border-[#38BDF8]/80 opacity-0 sm:h-72 sm:w-72"
          />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-6 text-center">
          {/* Two-part joining GAT + 25 Next Years Crest */}
          <div
            data-join-wrap
            className="relative flex items-center justify-center gap-4 px-4 py-3 sm:gap-7"
          >
            <img
              data-join-left
              src="/assets/college/gat_part_left.png"
              alt="Global Academy of Technology"
              className="relative z-10 h-32 w-auto object-contain drop-shadow-[0_2px_10px_rgba(14,38,48,0.65)] sm:h-36"
            />

            <div
              data-join-divider
              className="relative z-10 h-28 w-[2px] origin-center bg-gradient-to-b from-transparent via-[#F4A933] to-transparent sm:h-32"
            />

            <img
              data-join-right
              src="/assets/college/gat_part_right.png"
              alt="25 Next Years"
              className="relative z-10 h-32 w-auto object-contain drop-shadow-[0_2px_10px_rgba(14,38,48,0.65)] sm:h-36"
            />
          </div>

          <div className="flex max-w-full flex-col items-center gap-3 px-4 sm:flex-row sm:items-center sm:gap-6 sm:text-left">
            <span className="font-jp-brush inline-block whitespace-nowrap text-[clamp(1.6rem,7.4vw,3.1rem)] leading-none tracking-[0.03em] text-[#FAF4E8]">
              {HERO_LETTERS.map((ch, idx) => (
                <span
                  key={`${ch}-${idx}`}
                  data-curtain-char
                  className="inline-block align-baseline"
                >
                  {ch}
                </span>
              ))}
              <span data-curtain-char className="ml-2 inline-block align-baseline sm:ml-4">
                1.0
              </span>
            </span>
            <div
              data-curtain-side
              className="border-t border-[#FAF4E8]/35 pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.18em] text-[#F4A933] sm:text-sm">
                24-Hour Hackathon
              </p>
              <p className="font-sans-clean mt-0.5 text-xs tracking-[0.12em] text-[#FAF4E8]/85 uppercase sm:text-sm">
                at GAT · Bengaluru
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-reactive magical watercolour colour-blend aura */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle at 24% 28%, rgba(217,107,39,0.18) 0%, rgba(244,169,51,0.08) 40%, transparent 72%)',
        }}
      />

      {/* Subtle organic watercolour paper grain across the entire world */}
      <div
        aria-hidden="true"
        className="washi-paper-grain pointer-events-none fixed inset-0 z-30 opacity-80 mix-blend-overlay"
      />

      {/* Drifting vermilion/cream petals & subtle water ripples */}
      <WatercolourCanvasEffects />

      {/* Top hairline scroll progress bar */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent">
        <div
          ref={progressRef}
          className={`h-full w-full origin-left scale-x-0 bg-gradient-to-r ${
            isDark
              ? 'from-[#6366F1] via-[#A855F7] to-[#E879F9]'
              : 'from-[#D96B27] via-[#F4A933] to-[#D63628]'
          }`}
        />
      </div>

      {/* Fluid Scroll-Aware Navigation directly over the sky */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
          navScrolled
            ? isDark
              ? 'border-b border-[#FAF4E8]/10 bg-[#09070F]/70 backdrop-blur-md'
              : 'border-b border-[#162038]/12 bg-[#FAF4E8]/80 backdrop-blur-md'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center text-left transition-transform duration-300 hover:scale-[1.03] focus:outline-none cursor-pointer"
            aria-label="Genesis 1.0 Home"
          >
            <img
              src={isDark ? '/assets/genesis_logo_dark.png' : '/assets/genesis_logo_light.png'}
              alt="GENESIS 1.0 Official Logo"
              className={`h-11 w-auto object-contain sm:h-12 ${
                isDark
                  ? 'drop-shadow-[0_2px_10px_rgba(168,85,247,0.45)]'
                  : 'drop-shadow-[0_1px_10px_rgba(250,244,232,0.95)]'
              }`}
            />
          </button>

          <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative px-3 py-1.5 font-sans-clean text-xs font-medium tracking-[0.1em] transition-all duration-300 cursor-pointer ${
                    isActive
                      ? isDark
                        ? 'text-[#E879F9]'
                        : 'text-[#D96B27] font-bold'
                      : isDark
                        ? 'text-[#FAF4E8]/80 hover:text-[#FAF4E8] ink-text-shadow'
                        : 'text-[#162038]/85 hover:text-[#162038]'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-3 right-3 h-[2px] origin-center rounded-full transition-all duration-300 ${
                      isDark
                        ? 'bg-gradient-to-r from-[#A855F7] to-[#E879F9]'
                        : 'bg-gradient-to-r from-[#D96B27] to-[#F4A933]'
                    } ${isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'}`}
                  />
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleThemeToggle}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#FAF4E8]/40 text-[#FAF4E8] transition-all duration-300 hover:scale-105 hover:border-[#C084FC] cursor-pointer"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Sunset Light Mode' : 'Switch to Midnight Dark Mode'}
            >
              {isDark ? <Sun className="h-4 w-4 text-[#F4A933]" /> : <Moon className="h-4 w-4 text-[#FAF4E8]" />}
            </button>
            <button
              type="button"
              onClick={() => setDashboardOpen(true)}
              className="btn-ink-outline hidden items-center gap-2 whitespace-nowrap border-[#F4A933]/60 text-[#F4A933] hover:bg-[#F4A933] hover:text-[#04050B] md:inline-flex"
            >
              <Users className="h-3.5 w-3.5" />
              Team Dashboard
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#FAF4E8]/40 text-[#FAF4E8] transition-transform duration-200 active:scale-95 lg:hidden"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Fluid animated mobile drawer */}
        <div
          className={`overflow-hidden border-t border-[#FAF4E8]/15 backdrop-blur-md transition-all duration-300 ease-out lg:hidden ${
            isDark ? 'bg-[#070812]/95' : 'bg-[#0E2630]/95'
          } ${mobileMenuOpen ? 'max-h-[480px] opacity-100' : 'pointer-events-none max-h-0 border-t-0 opacity-0'}`}
        >
          <div className="flex flex-col gap-2 px-6 py-5">
            {NAV_LINKS.map((item, idx) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  style={{ transitionDelay: mobileMenuOpen ? `${idx * 28}ms` : '0ms' }}
                  className={`flex items-center justify-between py-1.5 text-left font-sans-clean text-sm tracking-[0.1em] transition-all duration-300 ${
                    isActive
                      ? isDark
                        ? 'text-[#E879F9]'
                        : 'text-[#F4A933]'
                      : 'text-[#FAF4E8]/85 hover:text-[#FAF4E8]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full transition-transform duration-300 ${
                      isDark ? 'bg-[#E879F9]' : 'bg-[#F4A933]'
                    } ${isActive ? 'scale-100' : 'scale-0'}`}
                  />
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setDashboardOpen(true);
              }}
              className="btn-ink-outline mt-2 w-full justify-center gap-2 border-[#F4A933]/60 text-[#F4A933]"
            >
              <Users className="h-3.5 w-3.5" />
              Team Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Desktop fluid side chapter rail */}
      <aside
        aria-label="Section Progress"
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
      >
        {NAV_LINKS.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-label={`Jump to ${item.label}`}
              className="group flex items-center gap-2.5 cursor-pointer"
            >
              <span
                className={`font-sans-clean text-[10px] uppercase tracking-[0.18em] transition-all duration-300 ${
                  isActive
                    ? 'translate-x-0 opacity-100 text-[#FAF4E8]'
                    : 'translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-80 text-[#FAF4E8]/75'
                }`}
              >
                {item.label}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? isDark
                      ? 'h-3 w-3 bg-[#E879F9] shadow-[0_0_12px_rgba(232,121,249,0.85)]'
                      : 'h-3 w-3 bg-[#F4A933] shadow-[0_0_12px_rgba(244,169,51,0.85)]'
                    : 'h-1.5 w-1.5 bg-[#FAF4E8]/40 group-hover:scale-125 group-hover:bg-[#FAF4E8]/80'
                }`}
              />
            </button>
          );
        })}
      </aside>

      <main>
        {/* ================================================================
            1. HOME — Artwork C: Bridge & Palace at Sunset
            Title in burnt-orange sky at upper left, palace visible on right,
            bridge and water lead down into Domains.
        ================================================================ */}
        <section
          id="home"
          className="relative flex min-h-[100svh] items-center overflow-hidden pt-20 pb-24 sm:items-start sm:pt-28 sm:pb-28"
        >
          <img
            src={
              isDark
                ? '/assets/backgrounds/home_alley_night.jpg'
                : '/assets/backgrounds/home_alley_day.jpg'
            }
            alt={
              isDark
                ? 'Night Tokyo alley with glowing red Genesis lantern'
                : 'Daylight Tokyo alley with red Genesis lantern'
            }
            data-hero-bg
            data-parallax="24"
            className="pointer-events-none absolute inset-0 h-[108%] w-full object-cover object-[70%_center] transition-opacity duration-500 sm:object-center"
            style={{
              filter: isDark
                ? 'contrast(1.06) saturate(1.08) brightness(0.92)'
                : 'contrast(1.04) saturate(1.05) brightness(1.02)',
            }}
          />

          {/* Calm twilight (dark) or bright morning (light) gradient for razor-sharp typography */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isDark
                ? 'linear-gradient(180deg, rgba(4,5,11,0.58) 0%, rgba(10,14,32,0.38) 52%, #04050B 100%)'
                : 'linear-gradient(180deg, rgba(250,244,232,0.62) 0%, rgba(14,38,48,0.42) 55%, #0E2630 100%)',
            }}
          />

          {/* Bottom water-ripple & dark-teal watercolour wash leading into Domains */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(14,38,48,0.72) 58%, #0E2630 100%)',
            }}
          />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
            {/* Subtle rotating Japanese ink seal watermark behind intro */}
            <svg
              data-hero-seal
              aria-hidden="true"
              viewBox="0 0 200 200"
              className="pointer-events-none absolute -left-10 -top-6 h-52 w-52 opacity-15 sm:h-72 sm:w-72"
              fill="none"
            >
              <circle cx="100" cy="100" r="88" stroke="#F4A933" strokeWidth="2" strokeDasharray="10 8" />
              <circle cx="100" cy="100" r="70" stroke="#FAF4E8" strokeWidth="1.5" />
              {[0, 120, 240].map((deg) => (
                <circle
                  key={deg}
                  cx="100"
                  cy="30"
                  r="7"
                  fill="#F4A933"
                  transform={`rotate(${deg} 100 100)`}
                />
              ))}
              <path
                d="M100 100 C100 84, 118 82, 120 98 C122 118, 92 126, 80 108 C66 86, 86 58, 114 62 C136 66, 146 92, 134 114 L152 128"
                stroke="#FAF4E8"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </svg>

            <div className="relative pt-14 sm:pt-16 lg:pt-10">
              {/* Top row: On phone college+genesis logos UP & GENESIS 1.0 DOWN; on laptop side by side, fitting cleanly in 100svh */}
              <div className="flex flex-col-reverse items-center gap-2 text-center sm:gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:text-left">
                <h1
                  aria-label="GENESIS 1.0"
                  className="font-jp-brush max-w-full overflow-visible whitespace-nowrap px-1 py-1 text-[clamp(1.85rem,8.2vw,2.75rem)] font-normal leading-[1.45] tracking-[0.015em] sm:px-2 sm:py-2 sm:text-[3.3rem] lg:text-[3.9rem] xl:text-[4.35rem]"
                >
                  {HERO_LETTERS.map((ch, idx) => (
                    <span
                      key={`${ch}-${idx}`}
                      data-hero-char
                      aria-hidden="true"
                      className={`${
                        isDark
                          ? 'genesis-shimmer-dark-theme bg-clip-text text-transparent'
                          : 'text-[#000000] drop-shadow-[0_2px_12px_rgba(255,255,255,0.45)]'
                      } inline-block align-baseline px-1.5 -mx-1 py-4 -my-4`}
                    >
                      {ch}
                    </span>
                  ))}
                  <span
                    data-hero-char
                    aria-hidden="true"
                    className={`${
                      isDark
                        ? 'genesis-shimmer-dark-theme bg-clip-text text-transparent'
                        : 'text-[#000000] drop-shadow-[0_2px_12px_rgba(255,255,255,0.45)]'
                    } ml-1.5 inline-block align-baseline px-1.5 -mx-1 py-4 -my-4 sm:ml-3`}
                  >
                    1.0
                  </span>
                </h1>

                {/* Right: Single clean non-wrapping row — GAT | 25 Next Years | Genesis 1.0 */}
                <div
                  data-hero-logo
                  className="relative flex w-full items-center justify-center lg:w-auto lg:justify-end"
                >
                  <div className="relative z-10 flex flex-nowrap items-center justify-center gap-1.5 sm:gap-4">
                    <img
                      src="/assets/college/gat_part_left.png"
                      alt="Global Academy of Technology"
                      className="h-7 w-auto object-contain sm:h-20 lg:h-24"
                    />
                    <div className="h-6 w-[2px] shrink-0 bg-gradient-to-b from-transparent via-[#F4A933] to-transparent sm:h-16 lg:h-20" />
                    <img
                      src="/assets/college/gat_part_right.png"
                      alt="25 Next Years"
                      className="h-7 w-auto object-contain sm:h-20 lg:h-24"
                    />
                    <div className="h-6 w-[2px] shrink-0 bg-gradient-to-b from-transparent via-[#F4A933] to-transparent sm:h-16 lg:h-20" />
                    <img
                      src={isDark ? '/assets/genesis_logo_dark.png' : '/assets/genesis_logo_light.png'}
                      alt="Genesis 1.0"
                      className="h-6 w-auto object-contain sm:h-16 lg:h-20"
                    />
                  </div>
                </div>
              </div>

              {/* Below the aligned top row: 24 HR Hackathon | ₹60,000 Prize Pool + Dept/Club + CTA/Clock */}
              <div className="mx-auto mt-2.5 flex w-full flex-col items-center text-center sm:mt-5 lg:mx-0 lg:items-start lg:text-left">
                <div
                  data-hero-side
                  className="ink-text-shadow lg:border-l-2 lg:border-[#F4A933]/85 lg:pl-5"
                >
                  <div className="flex flex-nowrap items-baseline justify-center gap-x-2 sm:gap-x-4 lg:justify-start">
                    <p className="flex items-baseline gap-1 whitespace-nowrap">
                      <span className="font-numeral text-base font-extrabold tracking-tight text-[#F4A933] sm:text-3xl lg:text-4xl">
                        24 HR
                      </span>
                      <span className="font-sans-clean text-[9px] font-bold uppercase tracking-[0.12em] text-[#FAF4E8] sm:text-base lg:text-lg">
                        Hackathon
                      </span>
                    </p>

                    <span aria-hidden="true" className="h-3.5 w-[2px] shrink-0 bg-[#FAF4E8]/45 sm:h-7" />

                    <button
                      type="button"
                      onClick={() => handleNavClick('prizes')}
                      className="flex items-baseline gap-1 whitespace-nowrap text-left transition-opacity hover:opacity-85 cursor-pointer"
                    >
                      <span className="font-numeral text-base font-extrabold tracking-tight text-[#FACC15] sm:text-3xl lg:text-4xl">
                        ₹60,000
                      </span>
                      <span className="font-sans-clean text-[9px] font-bold uppercase tracking-[0.12em] text-[#FAF4E8] sm:text-base lg:text-lg">
                        Prize Pool
                      </span>
                    </button>
                  </div>
                </div>

                <div
                  data-hero-stagger
                  className="mt-2.5 flex items-center justify-center gap-2 sm:mt-4 sm:gap-3 lg:justify-start"
                >
                  <img
                    src={isDark ? '/assets/anveshan_club_dark.png' : '/assets/anveshan_club_light.png'}
                    alt="ANVESHAN — CSE (AI & ML) Club"
                    className="h-8 w-8 shrink-0 rounded-full object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] sm:h-14 sm:w-14"
                  />
                  <div className="text-left ink-text-shadow">
                    <p className="font-sans-clean text-[9px] font-semibold uppercase tracking-[0.18em] text-[#F4A933] sm:text-xs sm:tracking-[0.2em]">
                      Presented By
                    </p>
                    <p className="font-sans-clean text-[11px] font-bold tracking-[0.05em] text-[#FAF4E8] sm:text-base sm:tracking-[0.06em]">
                      Department of CSE (AI &amp; ML) · ANVESHAN
                    </p>
                    <p className="font-sans-clean text-[10px] font-medium tracking-[0.06em] text-[#FAF4E8]/80 sm:text-xs">
                      at Global Academy of Technology, Bengaluru
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex w-full flex-col items-center gap-3.5 sm:mt-4 sm:gap-5 lg:max-w-none lg:flex-row lg:items-end lg:justify-between">
                  {/* On phone: Clock BEFORE Explore Domains (order-1); on desktop: Clock on RIGHT (lg:order-2) */}
                  <div className="order-1 lg:order-2">
                    <JapaneseClockTimeline
                      isDark={isDark}
                      onTimelineClick={() => handleNavClick('timeline')}
                    />
                  </div>

                  <div data-hero-stagger className="order-2 flex flex-col items-center justify-center gap-4 lg:order-1 lg:items-start">
                    {/* Japanese Painted Brush-Stroke Button: Register */}
                    <button
                      type="button"
                      onClick={() => setRegisterOpen(true)}
                      className="group relative inline-flex items-center justify-center px-6 py-3 transition-transform hover:scale-105 cursor-pointer sm:px-8 sm:py-3.5"
                    >
                      <svg
                        viewBox="0 0 220 68"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_4px_14px_rgba(220,38,38,0.45)]"
                      >
                        <path
                          d="M14,16 C55,6 145,10 205,14 C216,15 214,32 208,42 C202,54 175,58 115,56 C55,54 16,60 8,48 C2,38 5,20 14,16 Z"
                          fill="#DC2626"
                        />
                        <path
                          d="M4,26 L22,20 M198,48 L216,42"
                          stroke="#EF4444"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="relative z-10 whitespace-nowrap font-jp-brush text-lg tracking-[0.08em] text-[#FAF4E8] sm:text-xl">
                        Register
                      </span>
                    </button>

                    {/* Japanese Painted Brush-Stroke Button: Partner With Us */}
                    <button
                      type="button"
                      onClick={onOpenPartner}
                      className="group relative inline-flex items-center justify-center px-6 py-3 transition-transform hover:scale-105 cursor-pointer sm:px-8 sm:py-3.5"
                    >
                      <svg
                        viewBox="0 0 240 68"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_4px_14px_rgba(244,169,51,0.38)]"
                      >
                        <path
                          d="M12,18 C64,8 165,12 226,15 C236,16 234,34 228,44 C220,55 182,58 122,56 C62,54 18,59 9,46 C2,36 4,21 12,18 Z"
                          fill="#F4A933"
                        />
                        <path
                          d="M3,28 L20,22 M218,50 L236,44"
                          stroke="#FACC15"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="relative z-10 whitespace-nowrap font-jp-brush text-lg tracking-[0.06em] text-[#050814] sm:text-xl">
                        Partner With Us
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            2. DOMAINS — Painterly Dark-Teal & Burnt-Orange Watercolour Scene
            Combines C's sunset tones, D's ink splashes, and E's clean linework.
        ================================================================ */}
        <section
          id="domains"
          className={`relative overflow-hidden pt-24 pb-36 transition-colors duration-500 sm:pt-32 sm:pb-44 ${
            isDark ? 'bg-[#04050B]' : 'bg-[#0E2630]'
          }`}
        >
          <JapaneseLantern label="DOMAINS" kanji="領域" />
          {/* Dynamic Japanese City District Backdrop per selected domain */}
          <img
            key={DOMAINS[selectedDomain].id}
            src={DOMAINS[selectedDomain].desktopImg}
            alt={DOMAINS[selectedDomain].imgAlt}
            data-parallax="20"
            className="pointer-events-none absolute inset-0 h-[108%] w-full object-cover object-center opacity-35 transition-opacity duration-500 lg:opacity-50"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, rgba(4,5,11,0.94) 0%, rgba(4,5,11,0.78) 55%, rgba(15,23,42,0.52) 100%)'
                : 'linear-gradient(90deg, rgba(14,38,48,0.92) 0%, rgba(14,38,48,0.72) 55%, rgba(22,32,56,0.45) 100%)',
            }}
          />
          {/* Japanese City Skyline Silhouette along the base */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 140"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-12 left-0 right-0 h-28 w-full opacity-25"
            fill={isDark ? '#020308' : '#091820'}
          >
            <path d="M0,140 L0,85 L45,85 L45,50 L95,50 L95,95 L130,95 L130,30 L185,30 L185,78 L240,78 L240,42 L290,42 L290,100 L350,100 L350,20 L405,20 L405,88 L460,88 L460,55 L520,55 L520,90 L580,90 L580,35 L645,35 L645,82 L710,82 L710,48 L770,48 L770,96 L830,96 L830,15 L895,15 L895,75 L960,75 L960,44 L1020,44 L1020,88 L1090,88 L1090,28 L1150,28 L1150,92 L1220,92 L1220,54 L1285,54 L1285,84 L1360,84 L1360,40 L1440,40 L1440,140 Z" />
          </svg>
          {/* Subtle anime speed-lines & watercolour sunset horizon wash */}
          <div aria-hidden="true" className="anime-speed-lines pointer-events-none absolute inset-0" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 82% 24%, rgba(217,107,39,0.28) 0%, rgba(244,169,51,0.12) 28%, transparent 58%), radial-gradient(circle at 14% 78%, rgba(22,32,56,0.75) 0%, transparent 60%)',
            }}
          />

          {/* Clean ink linework water waves (inspired by Artwork E) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 220"
            className="animate-ink-ripple pointer-events-none absolute right-0 top-12 w-full opacity-20"
            fill="none"
          >
            <path
              d="M0 110 C 240 40, 480 180, 720 110 C 960 40, 1200 180, 1440 110"
              stroke="#FAF4E8"
              strokeWidth="1.2"
            />
            <path
              d="M0 142 C 260 72, 500 202, 740 132 C 980 62, 1220 192, 1440 128"
              stroke="#F4A933"
              strokeWidth="0.9"
            />
          </svg>

          <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            {/* Floating Japanese kanji artifact */}
            <span
              data-artifact-float
              aria-hidden="true"
              className="font-jp-brush pointer-events-none absolute right-6 top-0 select-none text-7xl text-[#FAF4E8]/[0.05] sm:text-9xl"
            >
              領域
            </span>
            <div data-reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="font-jp-brush text-base tracking-[0.18em] text-[#F4A933]">
                  THREE DOMAINS · 三つの都市領域
                </p>
                <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-[#FAF4E8] sm:text-5xl">
                  Domains
                </h2>
              </div>
              <p className="font-sans-clean max-w-md text-sm text-[#FAF4E8]/78">
                Step through five Japanese tech districts to inspect each track&apos;s focus.
              </p>
            </div>

            <div data-depth-card className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start">
              {/* Track selector list with hairline ink dividers (no card grid) */}
              <div className="lg:col-span-5">
                <div
                  data-stagger-group
                  className="divide-y divide-[#FAF4E8]/15 border-y border-[#FAF4E8]/15"
                >
                  {DOMAINS.map((domain, idx) => {
                    const active = idx === selectedDomain;
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        data-stagger-item
                        onClick={() => setSelectedDomain(idx)}
                        className={`flex w-full items-baseline justify-between py-4 text-left transition-colors cursor-pointer ${
                          active ? 'text-[#F4A933]' : 'text-[#FAF4E8]/80 hover:text-[#FAF4E8]'
                        }`}
                      >
                        <div className="flex items-baseline gap-4">
                          <span className="font-numeral text-xs tracking-widest opacity-70">
                            0{idx + 1}
                          </span>
                          <span className="font-serif-editorial text-xl font-semibold sm:text-2xl">
                            {domain.title}
                          </span>
                        </div>
                        <span className="font-sans-clean text-xs uppercase tracking-[0.16em] opacity-70">
                          {domain.jpTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active track reading area inside liquid-glass stage */}
              <div className="liquid-glass-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
                <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.22em] text-[#F4A933]">
                  Track 0{selectedDomain + 1} · {DOMAINS[selectedDomain].jpTitle}
                </p>
                <h3 className="font-serif-editorial mt-3 text-3xl font-bold text-[#FAF4E8] sm:text-4xl">
                  {DOMAINS[selectedDomain].title}
                </h3>
                <p className="font-sans-clean mt-4 max-w-2xl text-base leading-relaxed text-[#FAF4E8]/86">
                  {DOMAINS[selectedDomain].summary}
                </p>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#FAF4E8]/15 pt-5 text-xs tracking-[0.12em] text-[#FAF4E8]/75 uppercase">
                  {DOMAINS[selectedDomain].focusAreas.map((area) => (
                    <span key={area}>· {area}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Seamless gradient colour infusion (no hard wave seam) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px left-0 right-0 z-10 h-32 w-full sm:h-40"
            style={{
              background: isDark
                ? 'linear-gradient(to bottom, transparent 0%, rgba(4,5,11,0.75) 55%, #04050B 100%)'
                : 'linear-gradient(to bottom, transparent 0%, rgba(255,255,255,0.65) 55%, #FFFFFF 100%)',
            }}
          />
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            3. PRIZES — Artwork D: Ink Samurai with Gold/Orange/Vermilion Splashes
            Samurai on the right, ₹60,000 prize content on the left.
            White paper edges blended organically via SVG ink splashes.
        ================================================================ */}
        <section
          id="prizes"
          className={`relative overflow-hidden pt-16 pb-36 transition-colors duration-500 sm:pt-24 sm:pb-44 ${
            isDark ? 'bg-[#04050B] text-[#FAF4E8]' : 'bg-white text-[#162038]'
          }`}
        >
          <JapaneseLantern label="PRIZES" kanji="栄誉" />
          {/* Enhanced Anime Swordsman with Violet-Blue Blade */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-full md:w-[66%] lg:w-[60%]"
          >
            <img
              src={isDark ? '/assets/jp_gallery/samurai_armor.jpg' : '/assets/anime_scenes/anime_swordsman_white.jpg'}
              alt={isDark ? 'Traditional Japanese samurai armor in warm gold light' : 'Anime swordsman with crimson scarf and violet-blue energy blade'}
              data-parallax="18"
              className={`h-full w-full object-cover object-right ${
                isDark ? 'opacity-30 md:opacity-65' : 'opacity-25 md:opacity-95'
              }`}
            />
            <div
              className="absolute inset-0"
              style={{
                background: isDark
                  ? 'linear-gradient(90deg, #04050B 0%, rgba(4,5,11,0.9) 25%, rgba(4,5,11,0.45) 65%, transparent 100%)'
                  : 'linear-gradient(90deg, #FFFFFF 0%, rgba(255,255,255,0.88) 18%, rgba(255,255,255,0.08) 52%, transparent 100%)',
              }}
            />
          </div>

          <div data-depth-card className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <span
              data-artifact-float
              aria-hidden="true"
              className={`font-jp-brush pointer-events-none absolute right-10 -top-6 select-none text-7xl sm:text-9xl ${
                isDark ? 'text-[#FAF4E8]/[0.05]' : 'text-[#162038]/[0.06]'
              }`}
            >
              栄誉
            </span>
            <div data-reveal className="max-w-xl">
              <p className="font-jp-brush text-base tracking-[0.2em] text-[#F4A933]">
                HALL OF HONORS &amp; AWARDS · 栄誉賞
              </p>
              <h2
                className="font-serif-editorial mt-3 text-6xl font-extrabold tracking-tight text-[#FACC15] sm:text-7xl"
                style={{
                  textShadow: isDark
                    ? '0 4px 20px rgba(250,204,21,0.35)'
                    : '0 3px 0 #162038, 0 8px 24px rgba(22,32,56,0.28)',
                  WebkitTextStroke: isDark ? '0px' : '1px #162038',
                }}
              >
                ₹60,000
              </h2>
              <p
                className={`font-sans-clean mt-3 text-sm leading-relaxed sm:text-base ${
                  isDark ? 'text-[#FAF4E8]/80' : 'text-[#162038]/80'
                }`}
              >
                Trophies, honors, and cash distinctions awarded to the finest engineering craft.
              </p>

              <div
                data-stagger-group
                className={`mt-10 divide-y border-y ${
                  isDark
                    ? 'divide-[#FAF4E8]/15 border-[#FAF4E8]/15'
                    : 'divide-[#162038]/15 border-[#162038]/15'
                }`}
              >
                {PRIZE_BREAKDOWN.map((item, idx) => {
                  const medalColor =
                    idx === 0 ? '#FACC15' : idx === 1 ? '#CBD5E1' : idx === 2 ? '#FB923C' : '#38BDF8';
                  return (
                    <div
                      key={item.note}
                      data-stagger-item
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div className="flex items-center gap-3.5">
                        {/* Trophy / Honor Crest Icon */}
                        <svg
                          viewBox="0 0 24 24"
                          className="h-7 w-7 shrink-0"
                          fill="none"
                          stroke={medalColor}
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          {idx < 3 ? (
                            <>
                              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                              <path d="M4 22h16" />
                              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                            </>
                          ) : (
                            <>
                              <circle cx="12" cy="9" r="6" />
                              <path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526" />
                            </>
                          )}
                        </svg>
                        <div>
                          <p
                            className={`font-serif-editorial text-lg font-bold sm:text-xl ${
                              isDark ? 'text-[#FAF4E8]' : 'text-[#162038]'
                            }`}
                          >
                            {item.note}
                          </p>
                          <p
                            className={`font-sans-clean text-xs uppercase tracking-[0.16em] ${
                              isDark ? 'text-[#FAF4E8]/60' : 'text-[#162038]/65'
                            }`}
                          >
                            {item.rank}
                          </p>
                        </div>
                      </div>
                      <span
                        className="font-numeral text-2xl font-bold sm:text-3xl"
                        style={{ color: idx === 0 ? '#FACC15' : '#EF4444' }}
                      >
                        {item.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Seamless gradient colour infusion into Guidelines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-px left-0 right-0 z-10 h-32 w-full sm:h-40"
            style={{
              background: isDark
                ? 'linear-gradient(to bottom, transparent 0%, rgba(4,5,11,0.78) 55%, #04050B 100%)'
                : 'linear-gradient(to bottom, transparent 0%, rgba(22,32,56,0.7) 55%, #162038 100%)',
            }}
          />
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            4. GUIDELINES & TIMELINE (COMING SOON)
            Deep Indigo watercolour atmosphere with delicate gold/ink linework
        ================================================================ */}
        <section
          id="guidelines"
          className={`relative overflow-hidden py-20 text-[#FAF4E8] transition-colors duration-500 sm:py-28 ${
            isDark ? 'bg-[#04050B]' : 'bg-[#162038]'
          }`}
        >
          <JapaneseLantern label="RULES" kanji="規律" />
          <img
            src="/assets/jp_gallery/pagoda_eaves.jpg"
            alt="Vermilion Japanese pagoda timber eaves"
            data-parallax="20"
            className="pointer-events-none absolute inset-0 h-[108%] w-full object-cover object-center opacity-22"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isDark
                ? 'linear-gradient(180deg, #04050B 0%, rgba(4,5,11,0.82) 45%, #04050B 100%)'
                : 'linear-gradient(180deg, #162038 0%, rgba(22,32,56,0.82) 45%, #162038 100%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div data-reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="font-jp-brush text-base tracking-[0.18em] text-[#F4A933]">
                  RULES · 参加規定
                </p>
                <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-[#FAF4E8] sm:text-5xl">
                  How it works.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleNavClick('jury')}
                className="font-sans-clean text-xs font-bold uppercase tracking-[0.2em] text-[#F4A933] underline underline-offset-4 hover:text-[#FAF4E8] cursor-pointer"
              >
                Jury details →
              </button>
            </div>

            <div
              data-stagger-group
              className="mt-12 grid gap-x-10 gap-y-8 border-t border-[#FAF4E8]/15 pt-10 md:grid-cols-3"
            >
              {GUIDELINES.map((rule, idx) => (
                <div
                  key={rule.title}
                  data-stagger-item
                  className="border-b border-[#FAF4E8]/15 pb-6 transition-colors hover:border-[#F4A933]/60"
                >
                  <span className="font-numeral text-xs font-bold tracking-widest text-[#F4A933]">
                    0{idx + 1}
                  </span>
                  <h3 className="font-serif-editorial mt-2 text-xl font-bold text-[#FAF4E8]">
                    {rule.title}
                  </h3>
                  <p className="font-sans-clean mt-2 text-sm leading-relaxed text-[#FAF4E8]/78">
                    {rule.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            4B. SEPARATE TIMELINE PAGE — 13–14 March 2027
        ================================================================ */}
        <section
          id="timeline"
          className={`relative overflow-hidden py-24 text-[#FAF4E8] transition-colors duration-500 sm:py-32 ${
            isDark ? 'bg-[#04050B]' : 'bg-[#0E2630]'
          }`}
        >
          <JapaneseLantern label="TIMELINE" kanji="時限" />
          <img
            src="/assets/jp_gallery/tokyo_red.jpg"
            alt="Tokyo red kanji neon sign"
            data-parallax="20"
            className="pointer-events-none absolute inset-0 h-[108%] w-full object-cover object-center opacity-22"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, #04050B 0%, rgba(4,5,11,0.86) 55%, rgba(4,5,11,0.95) 100%)'
                : 'linear-gradient(90deg, #0E2630 0%, rgba(14,38,48,0.84) 55%, #0E2630 100%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div data-reveal className="lg:col-span-5">
                <p className="font-jp-brush text-base tracking-[0.18em] text-[#D96B27]">
                  TIMELINE · 日程
                </p>
                <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-[#FAF4E8] sm:text-5xl">
                  Event schedule.
                </h2>
                <p className="font-numeral mt-4 text-xl font-extrabold tracking-[0.12em] text-[#F4A933]">
                  13–14 March 2027
                </p>
                <p className="font-sans-clean mt-2 text-sm text-[#FAF4E8]/75">
                  Start time to be announced. All times are in IST.
                </p>
                <button
                  type="button"
                  onClick={() => setDashboardOpen(true)}
                  className="mt-6 inline-flex items-center gap-2 border border-[#F4A933]/60 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#F4A933] transition-colors hover:bg-[#F4A933] hover:text-[#04050B] cursor-pointer"
                >
                  Open Team Dashboard →
                </button>
              </div>

              <div className="space-y-6 border-l border-[#FAF4E8]/20 pl-6 lg:col-span-7">
                {[
                  { title: 'Registration', desc: 'Submit one request per team. The organisers review each entry.' },
                  { title: 'Arrival', desc: 'Check in with your individual QR pass.' },
                  { title: 'Opening ceremony', desc: 'Meet the organisers and get your challenge.' },
                  { title: 'Build and review', desc: 'Work on your prototype and complete Round 1.' },
                  { title: 'PPT upload', desc: 'Submit your presentation after Round 1.' },
                  { title: 'Final presentations and awards', desc: 'Present your project and meet the winning teams.' },
                ].map((step, idx) => (
                  <div key={step.title} className="relative">
                    <span className="absolute -left-[30px] top-1.5 h-3 w-3 rounded-full bg-[#F4A933] shadow-[0_0_10px_rgba(244,169,51,0.7)]" />
                    <p className="font-numeral text-[11px] font-bold tracking-widest text-[#F4A933]">
                      STEP 0{idx + 1}
                    </p>
                    <h3 className="font-serif-editorial mt-0.5 text-xl font-bold text-[#FAF4E8]">
                      {step.title}
                    </h3>
                    <p className="font-sans-clean mt-1 text-sm leading-relaxed text-[#FAF4E8]/78">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            5. SPONSORS & FAQ — Artwork E: Koi & Flowers on Dark Teal Water
            Text sits strictly inside a calm darkened wash band, never across
            busy koi or petals.
        ================================================================ */}
        <section
          id="sponsors"
          className={`relative overflow-hidden py-24 text-[#FAF4E8] transition-colors duration-500 sm:py-32 ${
            isDark ? 'bg-[#070812]' : 'bg-[#0E2630]'
          }`}
        >
          <JapaneseLantern label="SPONSORS" kanji="協賛" />
          {/* Glowing Japanese Chochin Lanterns */}
          <img
            src="/assets/jp_gallery/chochin_lanterns.jpg"
            alt="Traditional illuminated Japanese chochin lanterns"
            data-parallax="22"
            className="pointer-events-none absolute inset-0 h-[110%] w-full object-cover object-center opacity-30"
          />

          {/* Top & bottom watercolour blends */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-32"
            style={{
              background: 'linear-gradient(180deg, #162038 0%, transparent 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
            style={{
              background: 'linear-gradient(0deg, #0E2630 0%, transparent 100%)',
            }}
          />

          {/* Calm darkened wash band on the left/center for text readability */}
          <div data-depth-card className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div
              data-reveal
              className="liquid-glass-panel max-w-3xl rounded-2xl p-6 sm:p-10"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, rgba(7,8,18,0.88) 0%, rgba(28,16,54,0.82) 100%)'
                  : 'linear-gradient(135deg, rgba(14,38,48,0.90) 0%, rgba(22,32,56,0.84) 100%)',
              }}
            >
              {/* Sponsors */}
              <div>
                <p className="font-jp-brush text-base tracking-[0.18em] text-[#F4A933]">
                  PARTNERSHIP · 協賛
                </p>
                <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                  <h2 className="font-serif-editorial text-4xl font-bold text-[#FAF4E8] sm:text-5xl">
                    Sponsors
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenPartner}
                    className="btn-cream-solid"
                  >
                    Partner With Us
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-8 divide-y divide-[#FAF4E8]/15 border-y border-[#FAF4E8]/15">
                  {SPONSOR_TIERS.map((tier) => (
                    <div
                      key={tier.tier}
                      className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                    >
                      <div className="shrink-0">
                        <h3 className="font-serif-editorial text-lg font-semibold text-[#F4A933]">
                          {tier.tier}
                        </h3>
                        <p className="font-sans-clean text-xs tracking-[0.12em] text-[#FAF4E8]/60 uppercase">
                          {tier.slots}
                        </p>
                      </div>
                      <p className="font-sans-clean text-sm text-[#FAF4E8]/82 sm:text-right">
                        {tier.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* FAQ */}
              <div id="faq" data-reveal className="mt-16 border-t border-[#FAF4E8]/20 pt-12">
                <p className="font-jp-brush text-base tracking-[0.18em] text-[#D96B27]">
                  QUESTIONS · 質問
                </p>
                <h2 className="font-serif-editorial mt-2 text-3xl font-bold text-[#FAF4E8] sm:text-4xl">
                  FAQ
                </h2>

                <div className="mt-8 divide-y divide-[#FAF4E8]/15 border-y border-[#FAF4E8]/15">
                  {FAQ_ITEMS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer"
                        >
                          <span className="font-serif-editorial text-base font-semibold text-[#FAF4E8] sm:text-lg">
                            {item.question}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#F4A933] transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="font-sans-clean pb-4 text-sm leading-relaxed text-[#FAF4E8]/82">
                            {item.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            6. ORGANIZERS, JURY (COMING SOON) & REGISTRATION (COMING SOON)
        ================================================================ */}
        <section
          id="jury"
          className={`relative overflow-hidden py-24 text-[#FAF4E8] transition-colors duration-500 sm:py-28 ${
            isDark ? 'bg-[#070812]' : 'bg-[#0E2630]'
          }`}
        >
          <JapaneseLantern label="JURY" kanji="審査" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 75% 30%, rgba(217,107,39,0.2) 0%, transparent 55%)',
            }}
          />

          <img
            src="/assets/jp_gallery/jp_umbrellas.jpg"
            alt="Traditional Japanese paper umbrellas"
            data-parallax="18"
            className="pointer-events-none absolute inset-0 h-[108%] w-full object-cover object-center opacity-15"
          />
          <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="grid gap-12 border-t border-[#FAF4E8]/15 pt-14 md:grid-cols-2">
              {/* Jury */}
              <div data-stagger-item className="scroll-mt-24 border-b border-[#FAF4E8]/15 pb-8 md:border-b-0 md:border-r md:pr-10">
                <p className="font-jp-brush text-sm tracking-[0.18em] text-[#D96B27]">
                  PANEL · 審査員
                </p>
                <h2 className="font-serif-editorial mt-2 text-4xl font-bold">Jury</h2>
                <p className="font-numeral mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#F4A933]">
                  COMING SOON
                </p>
                <p className="font-sans-clean mt-3 max-w-md text-sm leading-relaxed text-[#FAF4E8]/78">
                  Industry engineers and academic evaluators will be announced prior to the event.
                </p>
              </div>

              {/* Registration */}
              <div id="registration" data-stagger-item className="pb-4 md:pl-4">
                <p className="font-jp-brush text-sm tracking-[0.18em] text-[#D63628]">
                  ENTRY · 登録
                </p>
                <h2 className="font-serif-editorial mt-2 text-4xl font-bold">Registration</h2>
                <p className="font-numeral mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-[#F4A933]">
                  COMING SOON
                </p>
                <p className="font-sans-clean mt-3 max-w-md text-sm leading-relaxed text-[#FAF4E8]/78">
                  Team registration and QR check-in portals will open shortly.
                </p>
              </div>
            </div>
          </div>
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>

        {/* ================================================================
            7. SEPARATE ORGANIZERS PAGE (College Logo + ANVESHAN + Dept of CSE AI&ML)
        ================================================================ */}
        <section
          id="organizers"
          className={`relative flex min-h-[100svh] scroll-mt-0 flex-col justify-center overflow-hidden pt-20 pb-16 text-[#FAF4E8] transition-colors duration-500 sm:pt-24 sm:pb-20 ${
            isDark ? 'bg-[#04050B]' : 'bg-[#0E2630]'
          }`}
        >
          <JapaneseLantern label="HOST" kanji="主催" />
          <div className="relative z-10 mx-auto w-full max-w-5xl px-5 text-center sm:px-8">
            <p className="font-jp-brush text-sm tracking-[0.22em] text-[#F4A933] sm:text-base">
              HOST · 主催
            </p>
            <h2 className="font-serif-editorial mt-1.5 text-3xl font-bold text-[#FAF4E8] sm:text-5xl">
              Organizers
            </h2>

            {/* College Logos (divider ONLY between GAT and 25 Years) + Round ANVESHAN */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 sm:mt-8 sm:gap-10">
              <div className="flex items-center gap-4">
                <img
                  src="/assets/college/gat_part_left.png"
                  alt="Global Academy of Technology"
                  className="h-20 w-auto object-contain sm:h-28"
                />
                <div className="h-16 w-[2px] bg-gradient-to-b from-transparent via-[#F4A933] to-transparent sm:h-22" />
                <img
                  src="/assets/college/gat_part_right.png"
                  alt="25 Next Years"
                  className="h-20 w-auto object-contain sm:h-28"
                />
              </div>

              <img
                src={isDark ? '/assets/anveshan_club_dark.png' : '/assets/anveshan_club_light.png'}
                alt="ANVESHAN — CSE (AI & ML) Club"
                className="h-20 w-20 rounded-full object-contain drop-shadow-[0_4px_18px_rgba(168,85,247,0.45)] sm:h-24 sm:w-24"
              />
            </div>

            <p className="font-zyukiharu mt-5 px-3 py-1.5 text-xl font-normal tracking-[0.06em] text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.8)] sm:mt-7 sm:text-3xl">
              Department of CSE (AI &amp; ML)
            </p>
            <p className="font-sans-clean mt-1.5 text-xs text-[#FAF4E8]/75 sm:text-sm">
              ANVESHAN Club · Global Academy of Technology, Ideal Homes Township, RR Nagar, Bengaluru 560098
            </p>
          </div>
          {/* Light centered bottom-middle scroll indicator */}
          <button
            type="button"
            onClick={() => handleNavClick('domains')}
            aria-label="Explore more below"
            className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 text-[#FAF4E8]/55 transition-colors hover:text-[#FAF4E8] cursor-pointer"
          >
            <span className="font-sans-clean text-[10px] font-medium uppercase tracking-[0.38em]">
              explore
            </span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </button>
        </section>
      </main>

      <footer
        className={`border-t border-[#FAF4E8]/15 pt-14 pb-8 transition-colors duration-500 ${
          isDark ? 'bg-[#04050B]' : 'bg-[#0E2630]'
        }`}
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Left: Logos + Department & Address */}
            <div className="md:col-span-4">
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src="/assets/genesis_logo_dark.png"
                  alt="Genesis 1.0"
                  className="h-9 w-auto object-contain"
                />
                <div className="flex items-center gap-2">
                  <img
                    src="/assets/college/gat_part_left.png"
                    alt="Global Academy of Technology"
                    className="h-9 w-auto object-contain"
                  />
                  <div className="h-7 w-[1.5px] bg-[#F4A933]/75" />
                  <img
                    src="/assets/college/gat_part_right.png"
                    alt="25 Next Years"
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <img
                  src={isDark ? '/assets/anveshan_club_dark.png' : '/assets/anveshan_club_light.png'}
                  alt="ANVESHAN — CSE (AI & ML)"
                  className="h-9 w-9 rounded-full object-contain"
                />
              </div>
              <p className="font-sans-clean mt-4 text-sm font-bold text-[#FAF4E8]">
                Department of CSE (AI &amp; ML) · ANVESHAN
              </p>
              <p className="font-sans-clean mt-1.5 text-xs leading-relaxed text-[#FAF4E8]/70">
                Global Academy of Technology
                <br />
                Ideal Homes Township, RR Nagar
                <br />
                Bengaluru, Karnataka 560098
              </p>
              <a
                href="https://maps.google.com/?q=Global+Academy+of+Technology+RR+Nagar+Bengaluru+560098"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FAF4E8] underline underline-offset-4 hover:text-[#F4A933]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#F4A933]" />
                Get directions
              </a>
            </div>

            {/* Quick Links */}
            <div className="md:col-span-2">
              <p className="font-sans-clean text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A933]">
                Quick Links
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[#FAF4E8]/80">
                {['home', 'domains', 'prizes', 'timeline', 'guidelines', 'organizers'].map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(id)}
                      className="capitalize hover:text-[#F4A933] cursor-pointer"
                    >
                      {id}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Connect + Attractive Clickable Instagram */}
            <div className="md:col-span-3">
              <p className="font-sans-clean text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A933]">
                Connect
              </p>
              <div className="mt-4 space-y-3 text-sm">
                <a
                  href="mailto:genesis.cml@gat.ac.in"
                  className="flex items-center gap-2.5 text-[#FAF4E8]/85 hover:text-[#F4A933]"
                >
                  <Mail className="h-4 w-4 text-[#F4A933]" />
                  genesis.cml@gat.ac.in
                </a>

                <a
                  href="https://instagram.com/genesis.cml"
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-2.5 rounded-full border border-[#F43F5E]/45 bg-gradient-to-r from-[#E11D48]/20 via-[#A855F7]/20 to-[#F59E0B]/20 px-4 py-2 text-xs font-bold tracking-[0.08em] text-[#FAF4E8] transition-all hover:scale-[1.03] hover:border-[#F43F5E] hover:shadow-[0_0_18px_rgba(244,63,94,0.35)]"
                >
                  <Instagram className="h-4 w-4 text-[#FB7185] transition-transform group-hover:rotate-12" />
                  <span>@genesis.cml</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#FACC15]" />
                </a>

                <div>
                  <button
                    type="button"
                    onClick={onOpenPartner}
                    className="text-sm text-[#FAF4E8]/85 hover:text-[#F4A933] cursor-pointer"
                  >
                    Partner with us →
                  </button>
                </div>
              </div>
            </div>

            {/* Help & Support + Team Dashboard Trigger */}
            <div className="md:col-span-3">
              <p className="font-sans-clean text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A933]">
                Event Day &amp; Support
              </p>
              <div className="mt-4 space-y-2.5 text-sm text-[#FAF4E8]/80">
                <button
                  type="button"
                  onClick={() => setDashboardOpen(true)}
                  className="flex items-center gap-2 font-semibold text-[#38BDF8] hover:text-[#F4A933] cursor-pointer"
                >
                  <Users className="h-4 w-4" />
                  Open Team Dashboard →
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('faq')}
                  className="block hover:text-[#F4A933] cursor-pointer"
                >
                  FAQs
                </button>
                <button
                  type="button"
                  onClick={() => handleNavClick('jury')}
                  className="block hover:text-[#F4A933] cursor-pointer"
                >
                  Jury
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#FAF4E8]/15 pt-6 text-xs text-[#FAF4E8]/60">
            <p>© 2027 GENESIS · Code. Craft. Genesis. · GAT Bengaluru</p>
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="hover:text-[#F4A933] cursor-pointer"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>

      <TeamDashboard
        isOpen={dashboardOpen}
        onClose={() => setDashboardOpen(false)}
        onOpenPartner={onOpenPartner}
        onNavigate={handleNavClick}
      />

      <RegisterModal isOpen={registerOpen} onClose={() => setRegisterOpen(false)} />

      <JapaneseScrollRope onPullToHome={() => handleNavClick('home')} />
    </div>
  );
}
