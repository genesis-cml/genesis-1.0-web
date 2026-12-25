import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Mail } from 'lucide-react';
import { FAQ_ITEMS, JUDGE_PILLARS, SPONSOR_TIERS } from '../data/genesisData';

export const SponsorsJudgesFaq: React.FC = () => {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  return (
    <div>
      {/* =======================================================
          07. SPONSORS
          ======================================================= */}
      <section
        id="sponsors"
        className="relative py-24 sm:py-28 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/86 backdrop-blur-sm"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                  07 · SPONSORS
                </span>
                <span className="font-jp-editorial text-lg">協賛</span>
              </div>
              <h2 className="type-h2">Partner With Us</h2>
            </div>
            <a
              href="mailto:partners@genesis-hackathon.org?subject=Genesis%201.0%20Partnership"
              className="btn-genesis-secondary w-full sm:w-auto"
            >
              <Mail className="w-4 h-4" />
              Partner Deck
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[var(--border-strong)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-hairline)]">
            {SPONSOR_TIERS.map((s) => (
              <div key={s.tier} className="py-8 md:px-8 first:md:pl-0 last:md:pr-0 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-tech text-[10px] text-[var(--accent-vermilion)]">
                    {s.tier}
                  </span>
                  <span className="font-jp-editorial text-sm text-[var(--text-muted)]">
                    {s.jpTier}
                  </span>
                </div>
                <h3 className="type-h3">{s.slots}</h3>
                <p className="type-body">{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =======================================================
          08. JUDGES
          ======================================================= */}
      <section
        id="judges"
        className="relative py-24 sm:py-28 border-t border-[var(--border-hairline)] bg-[var(--bg-void)]/78"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                  08 · JUDGES
                </span>
                <span className="font-jp-editorial text-lg">審査</span>
              </div>
              <h2 className="type-h2">Jury Panel</h2>
            </div>
            <span className="font-tech text-[11px] text-[var(--text-muted)]">
              ANNOUNCING SOON
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-strong)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
            {JUDGE_PILLARS.map((judge) => (
              <div key={judge.discipline} className="py-8 sm:px-6 first:sm:pl-0 space-y-2">
                <span className="font-jp-editorial text-lg text-[var(--accent-vermilion)] block">
                  {judge.jpDiscipline}
                </span>
                <h3 className="font-serif-jp text-xl font-bold">{judge.discipline}</h3>
                <p className="type-support">{judge.criteria}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =======================================================
          09. FAQ
          ======================================================= */}
      <section
        id="faq"
        className="relative py-24 sm:py-28 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/86 backdrop-blur-sm"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                09 · FAQ
              </span>
              <span className="font-jp-editorial text-lg">質問</span>
            </div>
            <h2 className="type-h2">Questions</h2>
          </div>

          <div className="lg:col-span-8 border-t border-[var(--border-strong)] divide-y divide-[var(--border-hairline)]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className="w-full py-6 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span className="font-serif-jp font-bold text-lg sm:text-xl group-hover:text-[var(--accent-vermilion)] transition-colors">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[var(--accent-vermilion)] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-panel-${item.id}`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pb-6 pr-6">
                          <p className="type-body">{item.answer}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
