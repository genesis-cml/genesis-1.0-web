import React from 'react';
import { Bell } from 'lucide-react';
import { DOMAIN_BONUSES, GUIDELINES, PRIZE_TIERS } from '../data/genesisData';

interface PrizesGuidelinesTimelineProps {
  onOpenRegister: () => void;
}

export const PrizesGuidelinesTimeline: React.FC<PrizesGuidelinesTimelineProps> = ({
  onOpenRegister,
}) => {
  return (
    <div>
      {/* =======================================================
          04. PRIZES — Kintsugi Ledger Rows
          ======================================================= */}
      <section
        id="prizes"
        className="relative py-24 sm:py-32 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/86 backdrop-blur-sm"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                  04 · PRIZES
                </span>
                <span className="font-jp-editorial text-lg">賞金</span>
              </div>
              <h2 className="type-h2">$10,000 Prize Pool</h2>
            </div>
            <span className="hanko-seal text-base px-2.5 py-1.5">褒賞</span>
          </div>

          <div className="border-t border-[var(--border-strong)] divide-y divide-[var(--border-hairline)]">
            {PRIZE_TIERS.map((tier) => (
              <div
                key={tier.rank}
                className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline"
              >
                <div className="md:col-span-2 flex items-center gap-4">
                  <span className="font-tech text-xs text-[var(--accent-vermilion)]">
                    {tier.rank}
                  </span>
                  <span className="font-jp-editorial text-base text-[var(--text-muted)]">
                    {tier.jpTitle}
                  </span>
                </div>
                <div className="md:col-span-4">
                  <h3 className="type-h3">{tier.title}</h3>
                </div>
                <div className="md:col-span-3">
                  <span
                    className={`type-num text-4xl sm:text-5xl ${
                      tier.featured ? 'text-[var(--accent-vermilion)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {tier.amount}
                  </span>
                </div>
                <div className="md:col-span-3 text-sm text-[var(--text-muted)] space-y-1">
                  {tier.perks.map((perk) => (
                    <div key={perk}>— {perk}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 pt-8 border-t border-[var(--border-hairline)]">
            {DOMAIN_BONUSES.map((bonus) => (
              <div key={bonus.title} className="flex items-baseline justify-between gap-4">
                <span className="font-serif-jp font-semibold text-base">{bonus.title}</span>
                <span className="font-tech text-xs text-[var(--accent-gold)] shrink-0">
                  {bonus.reward}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =======================================================
          05. GUIDELINES — Numbered Sumi Rules
          ======================================================= */}
      <section
        id="guidelines"
        className="relative py-24 sm:py-28 border-t border-[var(--border-hairline)] bg-[var(--bg-void)]/78"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                05 · RULES
              </span>
              <span className="font-jp-editorial text-lg">規約</span>
            </div>
            <h2 className="type-h2">Guidelines</h2>
          </div>

          <div className="lg:col-span-8 border-t border-[var(--border-strong)] divide-y divide-[var(--border-hairline)]">
            {GUIDELINES.map((rule) => (
              <article
                key={rule.num}
                className="py-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-10"
              >
                <span className="font-tech text-xs text-[var(--accent-vermilion)] shrink-0">
                  {rule.num}
                </span>
                <div className="space-y-1">
                  <h3 className="font-serif-jp text-xl font-bold">{rule.title}</h3>
                  <p className="type-body">{rule.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =======================================================
          06. TIMELINE — Minimal Horizon Band
          ======================================================= */}
      <section
        id="timeline"
        className="relative py-28 sm:py-36 border-t border-[var(--border-hairline)] bg-transparent"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                06 · TIMELINE
              </span>
              <span className="font-jp-editorial text-lg">近日公開</span>
            </div>
            <h2 className="type-h1 text-5xl sm:text-7xl">Coming Soon</h2>
          </div>

          <button
            type="button"
            onClick={onOpenRegister}
            className="btn-genesis-primary w-full sm:w-auto shrink-0"
          >
            <Bell className="w-4 h-4" />
            Notify Me
          </button>
        </div>
      </section>
    </div>
  );
};
