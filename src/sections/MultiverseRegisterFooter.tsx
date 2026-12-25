import React, { useState } from 'react';
import { ArrowUpRight, ExternalLink, Users } from 'lucide-react';
import { CHARACTERS, DOMAINS, NAV_ITEMS } from '../data/genesisData';
import { scrollToSection } from '../hooks/useSmoothScroll';
import { ResponsivePicture } from '../components/ResponsivePicture';

interface MultiverseRegisterFooterProps {
  onOpenRegisterWithSquad: (squadSummary?: string) => void;
}

export const MultiverseRegisterFooter: React.FC<MultiverseRegisterFooterProps> = ({
  onOpenRegisterWithSquad,
}) => {
  const [activeMemberIdx, setActiveMemberIdx] = useState(0);
  const [memberCallsigns, setMemberCallsigns] = useState<string[]>([
    'Aoto',
    'Sora',
    'Ren',
    'Kaito',
  ]);
  const [memberDomains, setMemberDomains] = useState<string[]>([
    DOMAINS[0].title,
    DOMAINS[3].title,
    DOMAINS[1].title,
    DOMAINS[2].title,
  ]);

  const activeChar = CHARACTERS[activeMemberIdx];

  const updateCallsign = (idx: number, val: string) => {
    setMemberCallsigns((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  const updateMemberDomain = (idx: number, val: string) => {
    setMemberDomains((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  const registerConfiguredSquad = () => {
    const summary = memberCallsigns
      .map((name, i) => `${name || CHARACTERS[i].name} (${CHARACTERS[i].role})`)
      .join(' · ');
    onOpenRegisterWithSquad(summary);
  };

  return (
    <div>
      {/* =======================================================
          10. TEAM — Ukiyo-e / Kakemono Character Gallery
          ======================================================= */}
      <section
        id="multiverse"
        className="relative py-24 sm:py-32 border-t border-[var(--border-hairline)] bg-[var(--bg-void)]/76 scroll-mt-14"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                  10 · TEAM
                </span>
                <span className="font-jp-editorial text-lg">部隊</span>
              </div>
              <h2 className="type-h2">4-Member Squad</h2>
            </div>

            <button
              type="button"
              onClick={registerConfiguredSquad}
              className="btn-genesis-primary w-full sm:w-auto shrink-0"
            >
              <Users className="w-4 h-4" />
              Deploy Squad
            </button>
          </div>

          {/* Desktop 4 Vertical Kakemono Plates */}
          <div className="hidden lg:grid grid-cols-4 gap-6 pt-2">
            {CHARACTERS.map((char, idx) => {
              const isSelected = idx === activeMemberIdx;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => setActiveMemberIdx(idx)}
                  className={`kakemono-frame p-4 flex flex-col justify-between text-left transition-all duration-300 cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-vermilion)] -translate-y-2 opacity-100'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="hanko-seal text-[10px] px-1.5 py-1">{char.slot}</span>
                    <span className="tategaki font-jp-editorial text-sm text-[var(--accent-vermilion)] tracking-[0.2em]">
                      {char.jpName}
                    </span>
                  </div>

                  <div className="h-[320px] w-full flex items-end justify-center my-2">
                    <ResponsivePicture
                      desktopSrc={char.imageDesktop}
                      mobileSrc={char.imageMobile}
                      alt={`${char.name} — ${char.role}`}
                      className="w-full h-full"
                      imgClassName="w-full h-full object-contain object-bottom character-feather-mask"
                    />
                  </div>

                  <div className="pt-3 border-t border-[var(--border-hairline)]">
                    <div className="font-serif-jp font-bold text-xl">
                      {memberCallsigns[idx] || char.name}
                    </div>
                    <div className="font-tech text-[10px] text-[var(--text-muted)] mt-1">
                      {char.role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mobile Focused Kakemono Plate */}
          <div className="lg:hidden space-y-5">
            <div className="kakemono-frame p-4 h-[340px] flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="hanko-seal text-xs px-2 py-1">{activeChar.slot}</span>
                <span className="tategaki font-jp-editorial text-sm text-[var(--accent-vermilion)] tracking-[0.2em]">
                  {activeChar.jpName}
                </span>
              </div>
              <ResponsivePicture
                key={activeChar.id}
                desktopSrc={activeChar.imageDesktop}
                mobileSrc={activeChar.imageMobile}
                alt={`${activeChar.name} — ${activeChar.role}`}
                className="w-full h-[85%]"
                imgClassName="w-full h-full object-contain object-bottom character-feather-mask"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CHARACTERS.map((char, idx) => {
                const selected = idx === activeMemberIdx;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setActiveMemberIdx(idx)}
                    className={`p-3 border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] border-transparent'
                        : 'border-[var(--border-hairline)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="font-tech text-[10px]">SLOT {char.slot}</div>
                    <div className="font-serif-jp font-bold text-base">
                      {memberCallsigns[idx] || char.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Squad Slot Editor Strip */}
          <div className="pt-8 border-t border-[var(--border-strong)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-4 space-y-1">
              <div className="font-tech text-[10px] text-[var(--accent-vermilion)]">
                SLOT {activeChar.slot} · {activeChar.jpRole}
              </div>
              <h3 className="type-h3">
                {memberCallsigns[activeMemberIdx] || activeChar.name}
              </h3>
            </div>

            <div className="lg:col-span-4">
              <label
                htmlFor="member-callsign-input"
                className="block font-tech text-[10px] mb-1.5 text-[var(--text-muted)]"
              >
                CALLSIGN
              </label>
              <input
                id="member-callsign-input"
                value={memberCallsigns[activeMemberIdx]}
                onChange={(e) => updateCallsign(activeMemberIdx, e.target.value)}
                className="w-full h-11 px-3.5 bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent-vermilion)] outline-none text-[var(--text-primary)] text-sm"
              />
            </div>

            <div className="lg:col-span-4">
              <label
                htmlFor="member-domain-input"
                className="block font-tech text-[10px] mb-1.5 text-[var(--text-muted)]"
              >
                DOMAIN
              </label>
              <select
                id="member-domain-input"
                value={memberDomains[activeMemberIdx]}
                onChange={(e) => updateMemberDomain(activeMemberIdx, e.target.value)}
                className="w-full h-11 px-3 bg-[var(--bg-input)] border border-[var(--border-hairline)] focus:border-[var(--accent-vermilion)] outline-none text-[var(--text-primary)] text-sm"
              >
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.title}>
                    {d.index} · {d.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
            <span>Character Art by <strong>{activeChar.author}</strong></span>
            <a
              href={activeChar.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[var(--accent-vermilion)] underline underline-offset-4 hover:opacity-75"
            >
              Source
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* =======================================================
          11. REGISTER — Serene Open Horizon Closing Band
          ======================================================= */}
      <section
        id="register"
        className="relative py-32 sm:py-40 border-t border-[var(--border-hairline)] bg-transparent"
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <span className="hanko-seal text-base px-2.5 py-1.5">登録</span>
              <span className="font-tech text-[11px] text-[var(--accent-vermilion)]">
                11 · REGISTER
              </span>
            </div>

            <h2 className="type-h1">
              <span>GENESIS </span>
              <span className="italic text-[var(--accent-vermilion)]">1.0</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={registerConfiguredSquad}
            className="btn-genesis-primary w-full sm:w-auto shrink-0"
          >
            Register Squad
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* =======================================================
          FOOTER
          ======================================================= */}
      <footer className="border-t border-[var(--border-strong)] bg-[var(--bg-deep)] py-10 px-5 sm:px-8 lg:px-12">
        <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="text-lg">
              <span className="brand-genesis">GENESIS </span>
              <span className="brand-version">1.0</span>
            </span>
            <p className="type-support text-xs">
              Character art by Noraneko Games · Photography from Pexels (see ASSET_ATTRIBUTION.md).
            </p>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.id);
                }}
                className="font-tech text-[10px] text-[var(--text-muted)] hover:text-[var(--accent-vermilion)] transition-colors"
              >
                {item.index} {item.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
};
