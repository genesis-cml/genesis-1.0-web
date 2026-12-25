import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles, Users, X } from 'lucide-react';
import { DOMAINS } from '../data/genesisData';

interface RegisterModalProps {
  isOpen: boolean;
  initialDomain?: string;
  initialSquadSummary?: string;
  onClose: () => void;
}

export const RegisterModal: React.FC<RegisterModalProps> = ({
  isOpen,
  initialDomain,
  initialSquadSummary,
  onClose,
}) => {
  const [squadName, setSquadName] = useState('');
  const [leadName, setLeadName] = useState('');
  const [email, setEmail] = useState('');
  const [domain, setDomain] = useState(initialDomain || DOMAINS[0].id);
  const [squadSize, setSquadSize] = useState('4');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  useEffect(() => {
    if (initialDomain) setDomain(initialDomain);
  }, [initialDomain]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!squadName.trim() || !leadName.trim() || !email.trim()) return;
    const hash = (
      Array.from(squadName + email).reduce(
        (acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0) % 100000,
        7
      ) % 10000
    )
      .toString()
      .padStart(4, '0');
    setSubmittedCode(`GNS-2027-${hash}`);
  };

  const resetAndClose = () => {
    setSubmittedCode(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-modal-title"
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={resetAndClose}
      className="fixed inset-0 z-[120] flex items-end justify-center bg-[#03040A]/80 p-0 backdrop-blur-md sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full overflow-y-auto overscroll-contain border border-[#EF4444]/40 bg-[#070812] text-[#FAF4E8] shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:max-w-lg sm:rounded-sm"
      >
        {/* Top Crimson Takumi Accent Bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#7F1D1D] via-[#EF4444] to-[#F4A933]" />

        {/* Subtle radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-[#DC2626]/15 blur-3xl"
        />

        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close registration dialog"
            className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-[#FAF4E8]/20 text-[#FAF4E8]/75 transition-colors hover:border-[#EF4444] hover:text-[#EF4444] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {submittedCode ? (
            <div className="space-y-5 py-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#EF4444]/45 bg-[#EF4444]/10 px-3 py-1 font-sans-clean text-[11px] font-bold uppercase tracking-[0.2em] text-[#EF4444]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Registered · 登録完了
              </div>

              <h3 id="register-modal-title" className="font-serif-editorial text-3xl font-bold text-[#FAF4E8]">
                Squad Pass Reserved
              </h3>

              <p className="font-sans-clean text-sm leading-relaxed text-[#FAF4E8]/78">
                Squad <strong className="text-[#FAF4E8]">{squadName}</strong> ({squadSize}{' '}
                {squadSize === '1' ? 'builder' : 'builders'}) is queued for GENESIS 1.0 updates at{' '}
                <span className="text-[#F4A933] underline">{email}</span>.
              </p>

              <div className="flex items-center justify-between border border-[#F4A933]/35 bg-[#0C0F1D] p-4">
                <div>
                  <p className="font-sans-clean text-[10px] font-bold uppercase tracking-[0.22em] text-[#FAF4E8]/55">
                    Provisional Pass ID
                  </p>
                  <p className="font-numeral mt-1 text-xl font-extrabold tracking-wider text-[#FACC15]">
                    {submittedCode}
                  </p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-[4px] border-2 border-[#EF4444] bg-[#7F1D1D]/50 font-serif-editorial text-sm font-bold text-[#FAF4E8]">
                  済
                </span>
              </div>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full bg-[#EF4444] py-3 font-sans-clean text-xs font-extrabold uppercase tracking-[0.2em] text-[#FAF4E8] transition-colors hover:bg-[#DC2626] cursor-pointer"
              >
                Return to Site
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2">
                <span className="font-jp-brush text-xs tracking-[0.22em] text-[#EF4444]">
                  ENTRY · 参加登録
                </span>
                <span className="text-[#FAF4E8]/25">·</span>
                <span className="font-sans-clean text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4A933]">
                  13–14 March 2027
                </span>
              </div>

              <h3 id="register-modal-title" className="font-serif-editorial mt-2 text-2xl font-bold text-[#FAF4E8] sm:text-3xl">
                Register Your Squad
              </h3>
              <p className="font-sans-clean mt-1.5 text-sm text-[#FAF4E8]/70">
                {initialSquadSummary
                  ? `Configured Roster: ${initialSquadSummary}`
                  : 'Reserve your 24-hour hackathon slot at Global Academy of Technology.'}
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="squadName"
                    className="mb-1.5 block font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                  >
                    Squad Name
                  </label>
                  <input
                    id="squadName"
                    required
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    placeholder="e.g. Shibuya Kernel"
                    className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3.5 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#EF4444]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="leadName"
                      className="mb-1.5 block font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                    >
                      Squad Lead
                    </label>
                    <input
                      id="leadName"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Your full name"
                      className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3.5 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#EF4444]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="squadSize"
                      className="mb-1.5 flex items-center gap-1.5 font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                    >
                      <Users className="h-3.5 w-3.5 text-[#F4A933]" />
                      Squad Size
                    </label>
                    <select
                      id="squadSize"
                      value={squadSize}
                      onChange={(e) => setSquadSize(e.target.value)}
                      className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3 font-sans-clean text-sm text-[#FAF4E8] outline-none transition-colors focus:border-[#EF4444]"
                    >
                      <option value="1">Solo (Matchmaking)</option>
                      <option value="2">2 Builders</option>
                      <option value="3">3 Builders</option>
                      <option value="4">4 Builders</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="leadEmail"
                    className="mb-1.5 block font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                  >
                    Contact Email
                  </label>
                  <input
                    id="leadEmail"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="lead@college.edu"
                    className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3.5 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#EF4444]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="domainSelect"
                    className="mb-1.5 flex items-center gap-1.5 font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#EF4444]" />
                    Primary Domain
                  </label>
                  <select
                    id="domainSelect"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3 font-sans-clean text-sm text-[#FAF4E8] outline-none transition-colors focus:border-[#EF4444]"
                  >
                    {DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.index} — {d.title}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="group relative mt-3 flex w-full items-center justify-center gap-2 py-3.5 transition-transform hover:scale-[1.01] cursor-pointer"
                >
                  <svg
                    viewBox="0 0 380 60"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_4px_16px_rgba(220,38,38,0.45)]"
                  >
                    <path
                      d="M12,12 C90,5 270,7 368,11 C376,12 375,30 370,42 C362,53 280,55 185,53 C90,52 16,56 8,44 C3,34 4,15 12,12 Z"
                      fill="#DC2626"
                    />
                  </svg>
                  <span className="relative z-10 inline-flex items-center gap-2 font-jp-brush text-lg tracking-[0.08em] text-[#FAF4E8]">
                    Lock Provisional Slot
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
