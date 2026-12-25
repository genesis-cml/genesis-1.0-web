import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { DOMAINS, FAQ_ITEMS, GUIDELINES, SPONSOR_TIERS } from '../../data/genesisData';
import { scrollToSection } from '../../hooks/useSmoothScroll';
import { registerProgressBar } from '../../state/scrollStore';
import { type AkihabaraTheme, BlenderSequenceCanvas } from './BlenderSequenceCanvas';
import { GenesisTetrisIntro } from './GenesisTetrisIntro';
import { CapsuleCompanion } from './CapsuleCompanion';

interface BlenderCityExperienceProps {
  activeChapter: number;
  onOpenPartner: () => void;
}

const DISTRICTS = [
  { id: 'home', code: '01', name: 'Home', district: 'Electric Town' },
  { id: 'domains', code: '02', name: 'Domains', district: 'Anime District' },
  { id: 'prizes', code: '03', name: 'Prizes', district: 'Arcade District' },
  { id: 'guidelines', code: '04', name: 'Guidelines', district: 'Technology Centre' },
  { id: 'timeline', code: '05', name: 'Timeline', district: 'Shibuya Crossing' },
  { id: 'sponsors', code: '06', name: 'Sponsors', district: 'Electric Tower' },
  { id: 'faq', code: '07', name: 'FAQ', district: 'Manga Café' },
];

const PRIZES = [
  { rank: 'First Prize', amount: '₹25,000', note: 'Overall Champion' },
  { rank: 'Second Prize', amount: '₹15,000', note: 'First Runner-Up' },
  { rank: 'Third Prize', amount: '₹10,000', note: 'Second Runner-Up' },
  { rank: 'Category Award', amount: '₹5,000', note: 'Best Social Impact' },
  { rank: 'Category Award', amount: '₹5,000', note: 'Best UI/UX or Open Innovation' },
];

/**
 * Pure text-only interface floating directly over the Blender-rendered Akihabara 3D city sequence.
 * No cards, no panels, no overlays beside clean typography and navigation.
 */
export function BlenderCityExperience({
  activeChapter,
  onOpenPartner,
}: BlenderCityExperienceProps) {
  const [selectedDomain, setSelectedDomain] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<AkihabaraTheme>('night');
  const [introDone, setIntroDone] = useState(false);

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

  const navigateTo = (id: string) => {
    setMobileMenuOpen(false);
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, '', `#${id}`);
    }
    scrollToSection(id);
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#050712] text-[#F8FAFC]">
      {!introDone && <GenesisTetrisIntro onComplete={() => setIntroDone(true)} />}

      {/* Blender 3D City + Walking Character Scroll Sequence */}
      <BlenderSequenceCanvas theme={theme} />

      {/* Pokéball-inspired Capsule Orb Companion rolling with scroll */}
      <CapsuleCompanion
        activeChapter={activeChapter}
        totalChapters={DISTRICTS.length}
        onNextChapter={() => navigateTo(DISTRICTS[(activeChapter + 1) % DISTRICTS.length].id)}
      />

      {/* Hairline scroll progress */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px]">
        <div
          ref={registerProgressBar}
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#F43F5E]"
        />
      </div>

      {/* Pure Transparent Text Navigation */}
      <header className="fixed top-0 left-0 right-0 z-40">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-serif-editorial text-sm font-bold tracking-[0.22em] text-white ink-text-shadow sm:text-base cursor-pointer"
          >
            GENESIS 1.0
          </button>

          <nav aria-label="District Navigation" className="hidden items-center gap-6 lg:flex">
            {DISTRICTS.map((d, idx) => (
              <button
                key={d.id}
                type="button"
                onClick={() => navigateTo(d.id)}
                className={`font-sans-clean text-xs font-medium tracking-[0.12em] transition-colors ink-text-shadow cursor-pointer ${
                  idx === activeChapter ? 'text-[#38BDF8]' : 'text-white/75 hover:text-white'
                }`}
              >
                {d.name}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'night' ? 'day' : 'night'))}
              className="inline-flex h-8 w-8 items-center justify-center text-white/85 hover:text-[#FACC15] transition-colors ink-text-shadow cursor-pointer"
              aria-label={theme === 'night' ? 'Switch to Clear Day lighting' : 'Switch to Warm Night lighting'}
              title={theme === 'night' ? 'Switch to Day' : 'Switch to Night'}
            >
              {theme === 'night' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenPartner}
              className="hidden font-sans-clean text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8] hover:underline ink-text-shadow sm:inline cursor-pointer"
            >
              Partner With Us
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center text-white lg:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="bg-[#050712]/90 px-6 py-4 backdrop-blur-md lg:hidden">
            <div className="flex flex-col gap-2.5">
              {DISTRICTS.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => navigateTo(d.id)}
                  className={`py-1 text-left font-sans-clean text-sm ${
                    idx === activeChapter ? 'text-[#38BDF8]' : 'text-white/80'
                  }`}
                >
                  {d.code} · {d.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Pure In-Scene 3D Perspective Typography Directly on the Video (no layer scrim) */}
      <main
        className="relative z-10"
        style={{
          textShadow: '0 2px 18px rgba(0,0,0,0.92), 0 1px 4px rgba(0,0,0,0.95)',
          perspective: '1200px',
        }}
      >
        {/* 01. HOME — ELECTRIC TOWN */}
        <section id="home" className="flex min-h-[100svh] items-center px-5 pt-24 pb-20 sm:px-8 lg:px-10">
          <div className="mx-auto w-full max-w-7xl">
            <motion.div
              initial={{ opacity: 0, x: -36 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              style={{ transform: 'rotateY(6deg)', transformOrigin: 'left center' }}
              className="max-w-xl"
            >
              <div className="mb-4 flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="rounded-lg bg-white/95 px-2.5 py-1 shadow-md">
                  <img
                    src="/assets/college/gat_logo.webp"
                    alt="Global Academy of Technology — 25 Years"
                    className="h-8 w-auto object-contain sm:h-10"
                  />
                </div>
                <img
                  src="/assets/genesis_logo_dark.png"
                  alt="Genesis 1.0"
                  className="h-9 w-auto object-contain sm:h-11"
                />
                <img
                  src={theme === 'night' ? '/assets/anveshan_club_dark.png' : '/assets/anveshan_club_light.png'}
                  alt="ANVESHAN — CSE (AI & ML)"
                  className="h-10 w-10 rounded-full object-contain sm:h-12 sm:w-12"
                />
              </div>
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#38BDF8]">
                01 · Electric Town · Akihabara
              </p>
              <h1 className="font-serif-editorial mt-3 text-5xl font-extrabold leading-none tracking-tight text-white sm:text-7xl lg:text-[5.25rem]">
                GENESIS 1.0
              </h1>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-sans-clean">
                <span className="font-numeral text-2xl font-extrabold text-[#FACC15] sm:text-3xl">
                  ₹60,000
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/90 sm:text-sm">
                  Prize Pool
                </span>
                <span className="text-white/40">|</span>
                <span className="font-numeral text-xl font-bold text-[#38BDF8] sm:text-2xl">
                  24 HR
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/90 sm:text-sm">
                  Hackathon · GAT
                </span>
              </p>
              <p className="font-sans-clean mt-4 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
                Global Academy of Technology, Bengaluru. Scroll to walk down Akihabara.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('domains')}
                className="mt-7 inline-flex items-center gap-2 font-sans-clean text-xs font-bold uppercase tracking-[0.2em] text-[#38BDF8] hover:text-white cursor-pointer"
              >
                Explore Domains
                <ArrowDown className="h-4 w-4" />
              </button>
            </motion.div>
          </div>
        </section>

        {/* 02. DOMAINS — ANIME DISTRICT */}
        <section id="domains" className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10">
          <div className="mx-auto flex w-full max-w-7xl justify-end">
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transform: 'rotateY(-6deg)', transformOrigin: 'right center' }}
              className="max-w-3xl text-left"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#A855F7]">
                02 · Anime District
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                Domains
              </h2>

              <div className="mt-8 grid gap-8 md:grid-cols-12">
                <div className="space-y-2 md:col-span-5">
                  {DOMAINS.map((domain, idx) => (
                    <button
                      key={domain.id}
                      type="button"
                      onClick={() => setSelectedDomain(idx)}
                      className={`block w-full py-1.5 text-left font-serif-editorial text-lg font-semibold transition-colors cursor-pointer ${
                        idx === selectedDomain ? 'text-[#38BDF8]' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      0{idx + 1} · {domain.title}
                    </button>
                  ))}
                </div>

                <div className="md:col-span-7">
                  <p className="font-sans-clean text-xs uppercase tracking-[0.2em] text-[#A855F7]">
                    {DOMAINS[selectedDomain].jpTitle}
                  </p>
                  <h3 className="font-serif-editorial mt-1 text-2xl font-bold text-white sm:text-3xl">
                    {DOMAINS[selectedDomain].title}
                  </h3>
                  <p className="font-sans-clean mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                    {DOMAINS[selectedDomain].summary}
                  </p>
                  <p className="mt-4 font-sans-clean text-xs uppercase tracking-[0.14em] text-white/70">
                    {DOMAINS[selectedDomain].focusAreas.join(' · ')}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 03. PRIZES — ARCADE DISTRICT */}
        <section id="prizes" className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10">
          <div className="mx-auto w-full max-w-7xl">
            <motion.div
              initial={{ opacity: 0, x: -32 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transform: 'rotateY(7deg)', transformOrigin: 'left center' }}
              className="max-w-xl"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#F43F5E]">
                03 · Arcade District
              </p>
              <h2 className="font-serif-editorial mt-2 text-5xl font-extrabold text-[#FACC15] sm:text-6xl">
                ₹60,000
              </h2>
              <p className="font-sans-clean mt-1 text-xs uppercase tracking-[0.2em] text-white/75">
                Prize Pool
              </p>

              <div className="mt-8 space-y-4">
                {PRIZES.map((p) => (
                  <div key={p.note} className="flex items-baseline justify-between gap-6">
                    <div>
                      <p className="font-serif-editorial text-lg font-semibold text-white">
                        {p.note}
                      </p>
                      <p className="font-sans-clean text-xs uppercase tracking-[0.14em] text-white/60">
                        {p.rank}
                      </p>
                    </div>
                    <span className="font-numeral text-xl font-bold text-[#FACC15] sm:text-2xl">
                      {p.amount}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* 04. GUIDELINES — TECHNOLOGY CENTRE */}
        <section id="guidelines" className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10">
          <div className="mx-auto flex w-full max-w-7xl justify-end">
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transform: 'rotateY(-6deg)', transformOrigin: 'right center' }}
              className="max-w-2xl"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#22D3EE]">
                04 · Technology Centre
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                Guidelines
              </h2>

              <div className="mt-8 space-y-5">
                {GUIDELINES.map((rule, idx) => (
                  <div key={rule.title}>
                    <h3 className="font-serif-editorial text-lg font-semibold text-white">
                      0{idx + 1} · {rule.title}
                    </h3>
                    <p className="font-sans-clean mt-1 text-sm leading-relaxed text-white/80">
                      {rule.detail}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* 05. TIMELINE — SHIBUYA CROSSING */}
        <section id="timeline" className="flex min-h-[90svh] items-center px-5 py-24 sm:px-8 lg:px-10">
          <div className="mx-auto w-full max-w-7xl">
            <motion.div
              initial={{ opacity: 0, x: -32 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-lg"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#3B82F6]">
                05 · Shibuya Crossing
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                Timeline
              </h2>
              <p className="font-numeral mt-4 text-xs font-bold uppercase tracking-[0.28em] text-[#38BDF8]">
                COMING SOON
              </p>
              <p className="font-sans-clean mt-2 text-sm leading-relaxed text-white/80">
                Full 24-hour sprint checkpoints, QR attendance logs, and demo timings will be
                published prior to opening ceremony.
              </p>
            </motion.div>
          </div>
        </section>

        {/* 06. SPONSORS — ELECTRIC TOWER */}
        <section id="sponsors" className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10">
          <div className="mx-auto flex w-full max-w-7xl justify-end">
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{ transform: 'rotateY(-6deg)', transformOrigin: 'right center' }}
              className="max-w-2xl"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#C084FC]">
                06 · Electric Tower
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-6">
                <h2 className="font-serif-editorial text-4xl font-bold text-white sm:text-5xl">
                  Sponsors
                </h2>
                <button
                  type="button"
                  onClick={onOpenPartner}
                  className="inline-flex items-center gap-1.5 font-sans-clean text-xs font-bold uppercase tracking-[0.18em] text-[#C084FC] hover:text-white cursor-pointer"
                >
                  Partner With Us
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-8 space-y-4">
                {SPONSOR_TIERS.map((tier) => (
                  <div key={tier.tier}>
                    <h3 className="font-serif-editorial text-lg font-semibold text-[#C084FC]">
                      {tier.tier} · <span className="text-xs text-white/60">{tier.slots}</span>
                    </h3>
                    <p className="font-sans-clean mt-0.5 text-sm text-white/80">
                      {tier.description}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* 07. FAQ — MANGA CAFÉ */}
        <section id="faq" className="flex min-h-[100svh] items-center px-5 py-24 sm:px-8 lg:px-10">
          <div className="mx-auto w-full max-w-7xl">
            <motion.div
              initial={{ opacity: 0, x: -32 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: false, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-2xl"
            >
              <p className="font-sans-clean text-xs font-semibold uppercase tracking-[0.26em] text-[#F59E0B]">
                07 · Manga Café
              </p>
              <h2 className="font-serif-editorial mt-2 text-4xl font-bold text-white sm:text-5xl">
                FAQ
              </h2>

              <div className="mt-8 space-y-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 py-2 text-left cursor-pointer"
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
                        <p className="font-sans-clean pb-2 text-sm leading-relaxed text-white/80">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-10 font-sans-clean text-xs text-white/65">
                Global Academy of Technology, Bengaluru ·{' '}
                <a href="mailto:genesis@gat.ac.in" className="text-[#38BDF8] hover:underline">
                  genesis@gat.ac.in
                </a>
              </p>
            </motion.div>
          </div>
        </section>
      </main>
    </div>
  );
}
