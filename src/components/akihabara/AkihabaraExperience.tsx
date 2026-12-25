import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { DOMAINS, FAQ_ITEMS, GUIDELINES, SPONSOR_TIERS } from '../../data/genesisData';
import { scrollToSection } from '../../hooks/useSmoothScroll';
import { registerProgressBar, scrollWorldState } from '../../state/scrollStore';
import { GatLogo } from '../GatLogo';
import { AkihabaraCity3D } from './AkihabaraCity3D';

interface AkihabaraExperienceProps {
  activeChapter: number;
  onOpenPartner: () => void;
}

const DISTRICTS = [
  { id: 'home', code: '01', name: 'Home', district: 'Electric Town', jp: '電気街' },
  { id: 'domains', code: '02', name: 'Domains', district: 'Anime District', jp: '領域街' },
  { id: 'prizes', code: '03', name: 'Prizes', district: 'Arcade District', jp: '遊技場' },
  { id: 'guidelines', code: '04', name: 'Guidelines', district: 'Technology Centre', jp: '技術館' },
  { id: 'timeline', code: '05', name: 'Timeline', district: 'Shibuya Crossing', jp: '渋谷交差点' },
  { id: 'sponsors', code: '06', name: 'Sponsors', district: 'Electric Tower', jp: '電波塔' },
  { id: 'faq', code: '07', name: 'FAQ', district: 'Manga Café', jp: '漫画喫茶' },
];

const PRIZES = [
  { rank: 'First Prize', amount: '₹25,000', note: 'Overall Champion' },
  { rank: 'Second Prize', amount: '₹15,000', note: 'First Runner-Up' },
  { rank: 'Third Prize', amount: '₹10,000', note: 'Second Runner-Up' },
  { rank: 'Category Award', amount: '₹5,000', note: 'Best Social Impact' },
  { rank: 'Category Award', amount: '₹5,000', note: 'Best UI/UX or Open Innovation' },
];

export function AkihabaraExperience({ activeChapter, onOpenPartner }: AkihabaraExperienceProps) {
  const [selectedDomain, setSelectedDomain] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReducedMotion(mq.matches);

    window.addEventListener('resize', onResize, { passive: true });
    mq.addEventListener('change', onMotion);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMotion);
    };
  }, []);

  // Track subtle desktop pointer parallax for 3D camera look-target
  useEffect(() => {
    if (isMobile || reducedMotion) return;
    const onPointerMove = (e: PointerEvent) => {
      scrollWorldState.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      scrollWorldState.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [isMobile, reducedMotion]);

  // Support browser back/forward navigation across district hashes
  useEffect(() => {
    const syncHash = () => {
      const id = window.location.hash.replace('#', '');
      if (id && DISTRICTS.some((d) => d.id === id)) {
        scrollToSection(id);
      }
    };
    window.addEventListener('hashchange', syncHash);
    window.addEventListener('popstate', syncHash);
    return () => {
      window.removeEventListener('hashchange', syncHash);
      window.removeEventListener('popstate', syncHash);
    };
  }, []);

  const navigateToDistrict = (id: string) => {
    setMobileMenuOpen(false);
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, '', `#${id}`);
    }
    scrollToSection(id);
  };

  const currentDistrict = DISTRICTS[Math.min(activeChapter, DISTRICTS.length - 1)];

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#050712] text-[#F8FAFC]">
      {/* Persistent Interconnected 3D Akihabara City World */}
      <AkihabaraCity3D isMobile={isMobile} reducedMotion={reducedMotion} />

      {/* Subtle top scroll progress bar */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] bg-white/5">
        <div
          ref={registerProgressBar}
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#F43F5E]"
        />
      </div>

      {/* Floating Transparent Navigation */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-white/10 bg-[#050712]/45 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => navigateToDistrict('home')}
            className="flex items-center gap-3 text-left cursor-pointer"
            aria-label="GENESIS 1.0 Electric Town Home"
          >
            <img
              src="/assets/genesis_logo_dark.png"
              alt="GENESIS 1.0 Logo"
              className="h-10 w-auto object-contain sm:h-11"
            />
          </button>

          <nav aria-label="District Navigation" className="hidden items-center gap-1 lg:flex">
            {DISTRICTS.map((d, idx) => {
              const active = idx === activeChapter;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => navigateToDistrict(d.id)}
                  className={`relative px-3 py-1.5 font-sans-clean text-xs font-medium tracking-[0.12em] transition-colors cursor-pointer ${
                    active ? 'text-[#38BDF8]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {d.name}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 left-3 right-3 h-[2px] bg-gradient-to-r from-[#38BDF8] to-[#A855F7] transition-transform duration-300 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden font-sans-clean text-[11px] uppercase tracking-[0.18em] text-[#38BDF8]/90 sm:inline">
              {currentDistrict.code} · {currentDistrict.district}
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center border border-white/25 text-white lg:hidden"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#050712]/92 px-6 py-4 backdrop-blur-md lg:hidden">
            <div className="flex flex-col gap-2">
              {DISTRICTS.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => navigateToDistrict(d.id)}
                  className={`flex items-center justify-between py-2 text-left font-sans-clean text-sm tracking-[0.1em] ${
                    idx === activeChapter ? 'text-[#38BDF8]' : 'text-white/80'
                  }`}
                >
                  <span>
                    {d.code} · {d.name}
                  </span>
                  <span className="text-xs text-white/50">{d.district}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Desktop Right-Edge District Rail */}
      <aside
        aria-label="City Districts"
        className="fixed right-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
      >
        {DISTRICTS.map((d, idx) => {
          const active = idx === activeChapter;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => navigateToDistrict(d.id)}
              className="group flex items-center gap-2.5 cursor-pointer"
              aria-label={`Travel to ${d.district}`}
            >
              <span
                className={`font-sans-clean text-[10px] uppercase tracking-[0.18em] transition-all ${
                  active ? 'opacity-100 text-[#38BDF8]' : 'opacity-0 group-hover:opacity-80 text-white/75'
                }`}
              >
                {d.district}
              </span>
              <span
                className={`block rounded-full transition-all ${
                  active
                    ? 'h-3 w-3 bg-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.9)]'
                    : 'h-1.5 w-1.5 bg-white/35 group-hover:bg-white/80'
                }`}
              />
            </button>
          );
        })}
      </aside>

      {/* Scrollable 3D Camera Journey Across 7 Interconnected Districts */}
      <main className="relative z-10">
        {/* 01. HOME — ELECTRIC TOWN */}
        <section
          id="home"
          className="flex min-h-[100svh] items-center px-5 pt-24 pb-20 sm:px-8 lg:px-10"
        >
          <div className="mx-auto w-full max-w-7xl">
            <div className="max-w-2xl">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#38BDF8]">
                01 · Electric Town · 秋葉原電気街
              </p>
              <h1 className="font-serif-editorial mt-4 text-5xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-7xl lg:text-[5.25rem]">
                GENESIS 1.0
              </h1>
              <div className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-l-2 border-[#38BDF8] pl-4">
                <span className="font-numeral text-2xl font-extrabold text-[#FACC15] sm:text-3xl">
                  ₹60,000
                </span>
                <span className="font-sans-clean text-xs font-bold uppercase tracking-[0.2em] text-white/90 sm:text-sm">
                  Prize Pool
                </span>
                <span aria-hidden="true" className="text-white/35">
                  |
                </span>
                <span className="font-numeral text-xl font-bold text-[#38BDF8] sm:text-2xl">
                  24 HR
                </span>
                <span className="font-sans-clean text-xs font-bold uppercase tracking-[0.2em] text-white/90 sm:text-sm">
                  Hackathon · GAT
                </span>
              </div>
              <p className="font-sans-clean mt-5 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
                Five engineering domains at Global Academy of Technology, Bengaluru. Scroll to
                travel through Akihabara.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigateToDistrict('domains')}
                  className="inline-flex min-h-[46px] items-center gap-2 bg-[#38BDF8] px-6 py-3 font-sans-clean text-xs font-bold uppercase tracking-[0.16em] text-[#050712] transition-colors hover:bg-white cursor-pointer"
                >
                  Enter Anime District
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenPartner}
                  className="inline-flex min-h-[46px] items-center gap-2 border border-white/30 bg-[#050712]/50 px-6 py-3 font-sans-clean text-xs font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md transition-colors hover:border-[#38BDF8] cursor-pointer"
                >
                  Partner With Us
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 02. DOMAINS — ANIME DISTRICT */}
        <section
          id="domains"
          className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10"
        >
          <div className="mx-auto w-full max-w-7xl">
            <div className="max-w-4xl border border-white/15 bg-[#050712]/65 p-6 backdrop-blur-md sm:p-10">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#A855F7]">
                02 · Anime District · 領域街
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                Domains
              </h2>

              <div className="mt-8 grid gap-8 lg:grid-cols-12">
                <div className="divide-y divide-white/10 border-y border-white/10 lg:col-span-5">
                  {DOMAINS.map((domain, idx) => {
                    const active = idx === selectedDomain;
                    return (
                      <button
                        key={domain.id}
                        type="button"
                        onClick={() => setSelectedDomain(idx)}
                        className={`flex w-full items-baseline justify-between py-3.5 text-left transition-colors cursor-pointer ${
                          active ? 'text-[#38BDF8]' : 'text-white/75 hover:text-white'
                        }`}
                      >
                        <span className="font-serif-editorial text-lg font-semibold">
                          0{idx + 1} · {domain.title}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.14em] opacity-70">
                          {domain.jpTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="border-l border-[#A855F7]/60 pl-5 lg:col-span-7">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A855F7]">
                    Track 0{selectedDomain + 1} · {DOMAINS[selectedDomain].jpTitle}
                  </p>
                  <h3 className="font-serif-editorial mt-2 text-2xl font-bold text-white sm:text-3xl">
                    {DOMAINS[selectedDomain].title}
                  </h3>
                  <p className="font-sans-clean mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                    {DOMAINS[selectedDomain].summary}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-xs uppercase tracking-[0.12em] text-white/70">
                    {DOMAINS[selectedDomain].focusAreas.map((area) => (
                      <span key={area}>· {area}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03. PRIZES — ARCADE DISTRICT */}
        <section
          id="prizes"
          className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10"
        >
          <div className="mx-auto flex w-full max-w-7xl justify-end">
            <div className="w-full max-w-2xl border border-[#F43F5E]/30 bg-[#050712]/70 p-6 backdrop-blur-md sm:p-10">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#F43F5E]">
                03 · Arcade District · 遊技場
              </p>
              <h2 className="font-serif-editorial mt-2 text-5xl font-extrabold text-[#FACC15] sm:text-6xl">
                ₹60,000
              </h2>
              <p className="font-sans-clean mt-2 text-xs uppercase tracking-[0.2em] text-white/70">
                Total Prize Pool
              </p>

              <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {PRIZES.map((p) => (
                  <div key={p.note} className="flex items-baseline justify-between gap-4 py-3.5">
                    <div>
                      <p className="font-serif-editorial text-lg font-semibold text-white">
                        {p.note}
                      </p>
                      <p className="text-xs uppercase tracking-[0.16em] text-white/55">{p.rank}</p>
                    </div>
                    <span className="font-numeral text-xl font-bold text-[#FACC15] sm:text-2xl">
                      {p.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 04. GUIDELINES — TECHNOLOGY CENTRE */}
        <section
          id="guidelines"
          className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10"
        >
          <div className="mx-auto w-full max-w-7xl">
            <div className="max-w-3xl border border-[#22D3EE]/30 bg-[#050712]/70 p-6 backdrop-blur-md sm:p-10">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#22D3EE]">
                04 · Technology Centre · 技術館
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                Guidelines
              </h2>

              <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {GUIDELINES.map((rule, idx) => (
                  <div key={rule.title} className="py-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-numeral text-xs text-[#22D3EE]">0{idx + 1}</span>
                      <h3 className="font-serif-editorial text-lg font-semibold text-white">
                        {rule.title}
                      </h3>
                    </div>
                    <p className="font-sans-clean mt-1.5 pl-7 text-sm leading-relaxed text-white/75">
                      {rule.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 05. TIMELINE — SHIBUYA CROSSING */}
        <section
          id="timeline"
          className="flex min-h-[90svh] items-center px-5 py-24 sm:px-8 lg:px-10"
        >
          <div className="mx-auto flex w-full max-w-7xl justify-center">
            <div className="w-full max-w-xl border border-[#3B82F6]/35 bg-[#050712]/72 p-7 text-center backdrop-blur-md sm:p-10">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#3B82F6]">
                05 · Shibuya Crossing · 渋谷交差点
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                Timeline
              </h2>
              <p className="font-numeral mt-6 text-xs font-bold uppercase tracking-[0.28em] text-[#38BDF8]">
                COMING SOON
              </p>
              <p className="font-sans-clean mt-3 text-sm leading-relaxed text-white/78">
                Full 24-hour sprint checkpoints, QR attendance logging, and demo schedules will be
                published prior to opening ceremony.
              </p>
            </div>
          </div>
        </section>

        {/* 06. SPONSORS — ELECTRIC TOWER */}
        <section
          id="sponsors"
          className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10"
        >
          <div className="mx-auto w-full max-w-7xl">
            <div className="max-w-3xl border border-[#C084FC]/30 bg-[#050712]/72 p-6 backdrop-blur-md sm:p-10">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#C084FC]">
                06 · Electric Tower · 電波塔
              </p>
              <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                <h2 className="font-serif-editorial text-4xl font-bold text-white sm:text-5xl">
                  Sponsors
                </h2>
                <button
                  type="button"
                  onClick={onOpenPartner}
                  className="inline-flex min-h-[42px] items-center gap-2 bg-[#C084FC] px-5 py-2.5 font-sans-clean text-xs font-bold uppercase tracking-[0.16em] text-[#050712] transition-colors hover:bg-white cursor-pointer"
                >
                  Partner With Us
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {SPONSOR_TIERS.map((tier) => (
                  <div
                    key={tier.tier}
                    className="flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <div>
                      <h3 className="font-serif-editorial text-lg font-semibold text-[#C084FC]">
                        {tier.tier}
                      </h3>
                      <p className="text-xs uppercase tracking-[0.14em] text-white/55">
                        {tier.slots}
                      </p>
                    </div>
                    <p className="font-sans-clean text-sm text-white/80 sm:text-right">
                      {tier.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 07. FAQ — MANGA CAFÉ */}
        <section
          id="faq"
          className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10"
        >
          <div className="mx-auto flex w-full max-w-7xl justify-end">
            <div className="w-full max-w-3xl border border-[#F59E0B]/30 bg-[#050712]/78 p-6 backdrop-blur-md sm:p-10">
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#F59E0B]">
                07 · Manga Café · 漫画喫茶
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                FAQ
              </h2>

              <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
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
                        <span className="font-serif-editorial text-base font-semibold text-white sm:text-lg">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#F59E0B] transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="font-sans-clean pb-4 text-sm leading-relaxed text-white/78">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6">
                <GatLogo compact />
                <div className="text-right">
                  <p className="font-sans-clean text-xs text-white/70">
                    Global Academy of Technology · Bengaluru
                  </p>
                  <a
                    href="mailto:genesis@gat.ac.in"
                    className="font-sans-clean text-xs font-semibold text-[#38BDF8] hover:underline"
                  >
                    genesis@gat.ac.in
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
