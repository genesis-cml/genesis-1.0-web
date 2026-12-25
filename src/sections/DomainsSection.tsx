import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { DOMAINS } from '../data/genesisData';
import { ResponsivePicture } from '../components/ResponsivePicture';

interface DomainsSectionProps {
  theme: 'light' | 'dark';
  onSelectDomainRegister: (domainId: string) => void;
}

export const DomainsSection: React.FC<DomainsSectionProps> = ({
  onSelectDomainRegister,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeDomain = DOMAINS[activeIndex];

  return (
    <section
      id="domains"
      className="relative py-24 sm:py-32 border-t border-[var(--border-hairline)] bg-[var(--bg-void)]/72 backdrop-blur-[2px]"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                03 · DOMAINS
              </span>
              <span className="font-jp-editorial text-lg">五領域</span>
            </div>
            <h2 className="type-h2">Five Tracks</h2>
          </div>
          <span className="font-jp-editorial text-2xl text-[var(--text-muted)]">
            {activeDomain.jpTitle}
          </span>
        </div>

        {/* Museum Exhibition Split: Hanging Scroll Artwork + Ruled Index List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Hanging Scroll Preview */}
          <div className="lg:col-span-5">
            <div className="kakemono-frame p-4 sm:p-5">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--bg-deep)]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeDomain.id}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0"
                  >
                    <ResponsivePicture
                      desktopSrc={activeDomain.desktopImg}
                      mobileSrc={activeDomain.mobileImg}
                      alt={activeDomain.imgAlt}
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover env-photo-grade"
                    />
                  </motion.div>
                </AnimatePresence>
                <div className="absolute top-4 right-4 hanko-seal bg-[var(--bg-void)]/85 text-xs px-2 py-1.5">
                  {activeDomain.index}
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between gap-4">
                <span className="font-serif-jp text-lg font-semibold">{activeDomain.title}</span>
                <button
                  type="button"
                  onClick={() => onSelectDomainRegister(activeDomain.id)}
                  className="inline-flex items-center gap-1.5 font-tech text-[10px] text-[var(--accent-vermilion)] hover:opacity-75 cursor-pointer"
                >
                  SELECT
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right: Crisp Hairline-Ruled Track Index */}
          <div className="lg:col-span-7 border-t border-[var(--border-strong)] divide-y divide-[var(--border-hairline)]">
            {DOMAINS.map((domain, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full text-left py-6 sm:py-8 px-2 sm:px-4 transition-colors cursor-pointer group ${
                    isActive ? 'bg-[var(--bg-surface)]' : 'hover:bg-[var(--bg-surface)]/50'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-5">
                      <span
                        className={`font-tech text-xs ${
                          isActive ? 'text-[var(--accent-vermilion)]' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {domain.index}
                      </span>
                      <h3 className="font-serif-jp text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                        {domain.title}
                      </h3>
                    </div>
                    <span className="font-jp-editorial text-lg text-[var(--accent-vermilion)] shrink-0">
                      {domain.jpTitle}
                    </span>
                  </div>

                  <div className="mt-3 pl-9 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {domain.focusAreas.map((area) => (
                        <span key={area} className="font-tech text-[10px] text-[var(--text-muted)]">
                          {area}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-indigo)] opacity-80 group-hover:opacity-100">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
