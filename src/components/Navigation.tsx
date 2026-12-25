import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, ArrowUpRight, Sun, Moon } from 'lucide-react';
import { NAV_ITEMS } from '../data/genesisData';
import { registerProgressBar } from '../state/scrollStore';
import { scrollToSection as lenisScrollTo } from '../hooks/useSmoothScroll';

interface NavigationProps {
  activeSection: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenRegister: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeSection,
  theme,
  onToggleTheme,
  onOpenRegister,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerProgressBar(progressRef.current);
    return () => registerProgressBar(null);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    lenisScrollTo(id);
  };

  const activeItem = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-[55]">
        {/* Thin Vermilion Scroll Progress Line */}
        <div className="h-[2px] w-full bg-[var(--border-hairline)] overflow-hidden">
          <div
            ref={progressRef}
            className="h-full w-full origin-left bg-[var(--accent-vermilion)]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>

        <div className="backdrop-blur-md bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)]">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-4">
            <a
              href="#hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('hero');
              }}
              className="flex items-center gap-3 shrink-0"
            >
              <span className="hanko-seal text-xs font-bold px-1.5 py-1">創</span>
              <span className="text-lg sm:text-xl">
                <span className="brand-genesis">GENESIS </span>
                <span className="brand-version">1.0</span>
              </span>
            </a>

            <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-7">
              {NAV_ITEMS.filter((i) =>
                ['intro', 'domains', 'prizes', 'guidelines', 'multiverse', 'faq'].includes(i.id)
              ).map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(item.id);
                    }}
                    className={`type-nav transition-opacity py-1 relative ${
                      isActive ? 'opacity-100 text-[var(--accent-vermilion)]' : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute -bottom-[21px] left-0 right-0 h-[2px] bg-[var(--accent-vermilion)]" />
                    )}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'light' ? 'Switch to Kyoto Night mode' : 'Switch to Washi Day mode'}
                className="inline-flex items-center gap-1.5 px-3 h-9 border border-[var(--border-hairline)] bg-[var(--btn-sec-bg)] text-[var(--text-primary)] font-tech text-[10px] cursor-pointer hover:border-[var(--accent-vermilion)] transition-colors"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">NIGHT</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                    <span className="hidden sm:inline">DAY</span>
                  </>
                )}
              </button>

              <div className="lg:hidden flex items-center gap-1.5 px-2 py-1 border border-[var(--border-hairline)] text-[10px] font-tech">
                <span>{activeItem.index}</span>
                <span>{activeItem.label}</span>
              </div>

              <button
                type="button"
                onClick={onOpenRegister}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 h-9 bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] font-ui text-xs font-semibold tracking-wider uppercase cursor-pointer hover:bg-[var(--accent-vermilion)] transition-colors"
              >
                Register
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                aria-expanded={mobileOpen}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 border border-[var(--border-strong)] bg-[var(--btn-sec-bg)] text-[var(--text-primary)] cursor-pointer"
              >
                {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Desktop Right-Edge Minimalist Ink Chapter Rail */}
      <aside
        aria-label="Scroll Chapter Rail"
        className="hidden 2xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-3 pointer-events-none"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="group relative flex items-center justify-end w-6 h-3 pointer-events-auto cursor-pointer"
              aria-label={`Jump to ${item.index} ${item.label}`}
            >
              <span
                className={`pointer-events-none absolute right-8 whitespace-nowrap font-serif-jp text-xs transition-all duration-200 ${
                  isActive
                    ? 'opacity-100 text-[var(--accent-vermilion)]'
                    : 'opacity-0 group-hover:opacity-100 text-[var(--text-muted)]'
                }`}
              >
                {item.index} · {item.jpLabel}
              </span>
              <span
                className="block transition-all duration-200"
                style={{
                  width: isActive ? '22px' : '6px',
                  height: '2px',
                  background: isActive ? 'var(--accent-vermilion)' : 'var(--border-hairline)',
                }}
              />
            </button>
          );
        })}
      </aside>

      {/* Mobile Full-Screen Shoji Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Section Directory"
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[60] lg:hidden bg-[var(--bg-void)] shoji-grid pt-6 pb-8 px-6 overflow-y-auto flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[var(--border-strong)] pb-4 mb-4">
                <span className="hanko-seal text-sm px-2 py-1">目次</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex items-center justify-center w-10 h-10 border border-[var(--border-strong)] text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="divide-y divide-[var(--border-hairline)]">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      className="w-full flex items-center justify-between py-3.5 text-left cursor-pointer"
                    >
                      <div className="flex items-baseline gap-4">
                        <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                          {item.index}
                        </span>
                        <span
                          className={`font-serif-jp text-xl ${
                            isActive ? 'font-bold text-[var(--accent-vermilion)]' : 'opacity-80'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span className="font-jp-editorial text-base text-[var(--text-muted)]">
                        {item.jpLabel}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-6 border-t border-[var(--border-hairline)] flex flex-col gap-3">
              <button type="button" onClick={onToggleTheme} className="btn-genesis-secondary w-full">
                {theme === 'light' ? 'Kyoto Night Mode' : 'Washi Day Mode'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenRegister();
                }}
                className="btn-genesis-primary w-full"
              >
                Register Squad
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
