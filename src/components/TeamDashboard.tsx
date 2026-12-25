import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Compass,
  FileUp,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';

interface TeamDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPartner: () => void;
  onNavigate?: (id: string) => void;
}

/**
 * Small, crisp, intentional mini anime-idol avatars (square badge format)
 * so every squad member is distinct, clear, and compact.
 */
const MiniAnimeIdol: React.FC<{ variant: number }> = ({ variant }) => {
  if (variant === 0) {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="bg0" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#bg0)" />
        <path d="M16,100 C20,76 36,72 50,72 C64,72 80,76 84,100 Z" fill="#0F172A" stroke="#F4A933" strokeWidth="2" />
        <path d="M44,72 L50,88 L56,72" fill="#DC2626" />
        <rect x="44" y="60" width="12" height="14" rx="4" fill="#FDE6D2" />
        <circle cx="50" cy="44" r="19" fill="#FDE6D2" />
        <path d="M29,42 C27,22 42,13 54,15 C68,17 75,28 71,44 C66,32 58,28 50,29 C40,29 33,35 29,42 Z" fill="#1E293B" />
        <rect x="34" y="25" width="32" height="5" rx="2.5" fill="#F4A933" />
        <circle cx="42" cy="44" r="3.4" fill="#0F172A" />
        <circle cx="58" cy="44" r="3.4" fill="#0F172A" />
        <circle cx="41" cy="43" r="1.2" fill="#38BDF8" />
        <circle cx="57" cy="43" r="1.2" fill="#38BDF8" />
        <path d="M45,54 Q50,58 55,54" fill="none" stroke="#9A3412" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="bg1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0E2630" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#bg1)" />
        <path d="M18,100 C22,76 36,72 50,72 C64,72 78,76 82,100 Z" fill="#FAF4E8" stroke="#38BDF8" strokeWidth="2" />
        <path d="M42,72 L50,86 L58,72" fill="#0284C7" />
        <rect x="44" y="60" width="12" height="14" rx="4" fill="#FAD7C4" />
        <path d="M26,42 C25,20 40,13 50,13 C62,13 75,21 74,44 L75,66 L25,66 Z" fill="#312E81" />
        <circle cx="50" cy="44" r="18" fill="#FAD7C4" />
        <path d="M32,37 C38,24 62,24 68,37 C61,31 55,34 50,29 C45,34 39,31 32,37 Z" fill="#312E81" />
        <circle cx="42" cy="45" r="3.2" fill="#0F172A" />
        <circle cx="58" cy="45" r="3.2" fill="#0F172A" />
        <circle cx="42" cy="45" r="6.2" fill="none" stroke="#F4A933" strokeWidth="1.6" />
        <circle cx="58" cy="45" r="6.2" fill="none" stroke="#F4A933" strokeWidth="1.6" />
        <line x1="48.2" y1="45" x2="51.8" y2="45" stroke="#F4A933" strokeWidth="1.6" />
        <path d="M46,55 Q50,58 54,55" fill="none" stroke="#BE123C" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#18181B" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#bg2)" />
        <path d="M16,100 C22,76 36,72 50,72 C64,72 78,76 84,100 Z" fill="#27272A" stroke="#EF4444" strokeWidth="2" />
        <rect x="44" y="60" width="12" height="14" rx="4" fill="#FDE6D2" />
        <circle cx="50" cy="44" r="19" fill="#FDE6D2" />
        <path d="M29,42 C28,20 43,13 54,14 C68,16 74,28 71,42 L63,31 L54,36 L45,30 L35,36 Z" fill="#E2E8F0" />
        <path d="M28,44 A22,24 0 0,1 72,44" fill="none" stroke="#EF4444" strokeWidth="3.5" />
        <rect x="25" y="38" width="7" height="14" rx="3.5" fill="#09090B" stroke="#EF4444" strokeWidth="1.4" />
        <rect x="68" y="38" width="7" height="14" rx="3.5" fill="#09090B" stroke="#EF4444" strokeWidth="1.4" />
        <circle cx="42" cy="45" r="3.4" fill="#7F1D1D" />
        <circle cx="58" cy="45" r="3.4" fill="#7F1D1D" />
        <circle cx="41" cy="43.8" r="1.2" fill="#FFFFFF" />
        <circle cx="57" cy="43.8" r="1.2" fill="#FFFFFF" />
        <path d="M46,55 L54,54" fill="none" stroke="#9A3412" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <defs>
        <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E1035" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#bg3)" />
      <path d="M66,35 C82,38 86,62 76,82 C72,68 70,54 65,45 Z" fill="#4C1D95" />
      <path d="M18,100 C22,76 36,72 50,72 C64,72 78,76 82,100 Z" fill="#1E1B4B" stroke="#A855F7" strokeWidth="2" />
      <rect x="44" y="60" width="12" height="14" rx="4" fill="#FAD7C4" />
      <circle cx="50" cy="44" r="18" fill="#FAD7C4" />
      <path d="M30,41 C28,20 43,13 53,15 C67,16 72,27 70,41 C62,31 52,30 44,33 C37,35 33,38 30,41 Z" fill="#5B21B6" />
      <circle cx="62" cy="28" r="3.4" fill="#FACC15" />
      <circle cx="42" cy="45" r="3.4" fill="#4C1D95" />
      <circle cx="58" cy="45" r="3.4" fill="#4C1D95" />
      <circle cx="41" cy="43.8" r="1.2" fill="#FFFFFF" />
      <circle cx="57" cy="43.8" r="1.2" fill="#FFFFFF" />
      <path d="M45,54 Q50,58 55,54" fill="none" stroke="#BE123C" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

const SQUAD_MEMBERS = [
  { id: 'GEN-104-01', name: 'Aarav Menon', badge: 'LEAD · 隊長', role: 'AI & ML Architect', accent: '#F4A933', variant: 0 },
  { id: 'GEN-104-02', name: 'Diya Kulkarni', badge: 'DEV · 開発', role: 'Full-Stack Engineer', accent: '#38BDF8', variant: 1 },
  { id: 'GEN-104-03', name: 'Rohan Nair', badge: 'SEC · 防衛', role: 'Cybersecurity Lead', accent: '#EF4444', variant: 2 },
  { id: 'GEN-104-04', name: 'Kavya Sharma', badge: 'SYS · 設計', role: 'Systems & Pitch', accent: '#A855F7', variant: 3 },
];

const QUICK_PAGES = [
  { id: 'home', label: 'Home' },
  { id: 'domains', label: 'Domains' },
  { id: 'prizes', label: 'Prizes' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'organizers', label: 'Organizers' },
];

export const TeamDashboard: React.FC<TeamDashboardProps> = ({
  isOpen,
  onClose,
  onOpenPartner,
  onNavigate,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [checkedInIds, setCheckedInIds] = useState<Record<string, boolean>>({
    'GEN-104-01': true,
  });

  if (!isOpen) return null;

  const activeMember = SQUAD_MEMBERS[selectedIdx];
  const isCheckedIn = Boolean(checkedInIds[activeMember.id]);

  const handleJump = (pageId: string) => {
    onClose();
    if (onNavigate) onNavigate(pageId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Genesis 1.0 Team Dashboard"
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[110] overflow-y-auto overscroll-contain bg-[#04050B] text-[#FAF4E8]"
    >
      {/* Subtle Takumi ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 80% 10%, rgba(239,68,68,0.12) 0%, transparent 45%), radial-gradient(circle at 12% 88%, rgba(244,169,51,0.1) 0%, transparent 45%)',
        }}
      />

      {/* Top Sticky Command Header */}
      <header className="sticky top-0 z-30 border-b border-[#FAF4E8]/12 bg-[#04050B]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/genesis_logo_dark.png"
              alt="Genesis 1.0"
              className="h-8 w-auto object-contain"
            />
            <div className="h-6 w-[1px] bg-[#FAF4E8]/15" />
            <div>
              <p className="font-jp-brush text-xs tracking-[0.2em] text-[#F4A933]">
                部隊盤 · SQUAD 104
              </p>
              <h1 className="font-serif-editorial text-lg font-bold leading-tight text-[#FAF4E8] sm:text-xl">
                Team Dashboard
              </h1>
            </div>
          </div>

          {/* Quick Jump Links */}
          <nav className="hidden items-center gap-4 lg:flex" aria-label="Dashboard page jump">
            <Compass className="h-3.5 w-3.5 text-[#F4A933]" />
            {QUICK_PAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleJump(p.id)}
                className="font-sans-clean text-xs font-medium tracking-[0.08em] text-[#FAF4E8]/65 transition-colors hover:text-[#F4A933] cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 border border-[#FAF4E8]/25 px-3.5 py-1.5 font-sans-clean text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF4E8] transition-colors hover:border-[#EF4444] hover:text-[#EF4444] cursor-pointer"
          >
            Back to Site
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-6xl space-y-6 px-5 py-6 sm:px-8 sm:py-8">
        {/* 01 · Compact Character Roster Strip (Small, Crisp, Clear) */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-sans-clean text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A933]">
              01 · Squad Roster (4 / 4)
            </p>
            <p className="font-sans-clean text-xs text-[#FAF4E8]/55">
              Select a member to view QR Entry &amp; Meal Pass
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SQUAD_MEMBERS.map((member, idx) => {
              const isSelected = idx === selectedIdx;
              const memberCheckedIn = Boolean(checkedInIds[member.id]);
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`flex items-center gap-3.5 rounded-sm border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#F4A933] bg-[#0B0E1D] shadow-[0_0_24px_rgba(244,169,51,0.16)]'
                      : 'border-[#FAF4E8]/12 bg-[#070913]/85 hover:border-[#FAF4E8]/35'
                  }`}
                >
                  {/* Small Crisp Avatar Frame */}
                  <div
                    className="h-14 w-14 shrink-0 overflow-hidden rounded-md border"
                    style={{ borderColor: member.accent }}
                  >
                    <MiniAnimeIdol variant={member.variant} />
                  </div>

                  {/* Member Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="font-sans-clean text-[9px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: member.accent }}
                      >
                        {member.badge}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          memberCheckedIn ? 'bg-emerald-400' : 'bg-[#FAF4E8]/25'
                        }`}
                        title={memberCheckedIn ? 'Checked In' : 'Pending Check-In'}
                      />
                    </div>
                    <p className="truncate font-serif-editorial text-sm font-bold text-[#FAF4E8]">
                      {member.name}
                    </p>
                    <p className="truncate font-sans-clean text-[11px] text-[#FAF4E8]/60">
                      {member.role}
                    </p>
                    <p className="mt-0.5 font-numeral text-[10px] tracking-[0.12em] text-[#FAF4E8]/40">
                      {member.id}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 02 · Command Grid: Pass + Challenge + PPT on Left | Event Info + Updates on Right */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-5 lg:col-span-7">
            {/* Active Member QR Entry & Meal Pass */}
            <div className="rounded-sm border border-[#FAF4E8]/15 bg-[#070913] p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#FAF4E8]/10 pb-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className="h-14 w-14 overflow-hidden rounded-md border"
                    style={{ borderColor: activeMember.accent }}
                  >
                    <MiniAnimeIdol variant={activeMember.variant} />
                  </div>
                  <div>
                    <p className="font-sans-clean text-[10px] font-bold uppercase tracking-[0.2em] text-[#F4A933]">
                      隊員証 · Digital Pass
                    </p>
                    <h2 className="font-serif-editorial text-xl font-bold text-[#FAF4E8]">
                      {activeMember.name}
                    </h2>
                    <p className="font-sans-clean text-xs text-[#FAF4E8]/65">
                      {activeMember.role} · <span className="font-numeral">{activeMember.id}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setCheckedInIds((prev) => ({
                      ...prev,
                      [activeMember.id]: !prev[activeMember.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 font-sans-clean text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    isCheckedIn
                      ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-300'
                      : 'border-[#F4A933]/50 bg-[#F4A933]/10 text-[#F4A933] hover:bg-[#F4A933] hover:text-[#04050B]'
                  }`}
                >
                  {isCheckedIn ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Checked In
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Mark Check-In
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-2 text-xs text-[#FAF4E8]/75">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-[#F4A933]" />
                    <span>Gate Entry Pass · Ready for Campus Scanner</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Utensils className="h-4 w-4 text-[#38BDF8]" />
                    <span>Meal Tokens: Lunch · Dinner · Midnight Chai · Breakfast</span>
                  </div>
                </div>

                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-sm border border-[#F4A933]/40 bg-[#FAF4E8] p-2 text-[#04050B]">
                  <QrCode className="h-12 w-12" />
                  <span className="mt-0.5 font-numeral text-[8px] font-bold tracking-wider">
                    {activeMember.id}
                  </span>
                </div>
              </div>
            </div>

            {/* Problem Statement */}
            <div className="rounded-sm border border-[#FAF4E8]/15 bg-[#070913] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-jp-brush text-xs tracking-[0.2em] text-[#F4A933]">
                  課題 · CHALLENGE
                </span>
                <span className="inline-flex items-center gap-1 font-sans-clean text-[11px] font-semibold text-[#EF4444]">
                  <Lock className="h-3.5 w-3.5" />
                  Locked Until Kickoff
                </span>
              </div>
              <h3 className="font-serif-editorial mt-2 text-lg font-bold text-[#FAF4E8]">
                Problem Statement
              </h3>
              <p className="font-sans-clean mt-1 text-sm text-[#FAF4E8]/70">
                Your domain problem statement unlocks on campus at 13 March 2027 kickoff.
              </p>
            </div>

            {/* Presentation Upload */}
            <div className="rounded-sm border border-[#FAF4E8]/15 bg-[#070913] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-jp-brush text-xs tracking-[0.2em] text-[#38BDF8]">
                  発表資料 · PRESENTATION
                </span>
                <span className="font-sans-clean text-[11px] text-[#FAF4E8]/55">
                  PPT / PPTX (Max 15 MB)
                </span>
              </div>

              <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-sm border border-dashed border-[#FAF4E8]/25 bg-[#0B0E1D] px-4 py-3 text-xs text-[#FAF4E8]/75 transition-colors hover:border-[#38BDF8]">
                <span className="inline-flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-[#38BDF8]" />
                  {selectedFile ? `Prepared: ${selectedFile}` : 'Stage your Round 1 pitch deck (.ppt / .pptx)'}
                </span>
                <input
                  type="file"
                  accept=".ppt,.pptx"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0]?.name || null)}
                />
                <span className="font-bold uppercase tracking-[0.14em] text-[#38BDF8]">Browse</span>
              </label>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-5 lg:col-span-5">
            {/* Venue & Host Card */}
            <div className="rounded-sm border border-[#FAF4E8]/15 bg-[#070913] p-5">
              <div className="flex items-center justify-between border-b border-[#FAF4E8]/10 pb-4">
                <img
                  src="/assets/genesis_logo_dark.png"
                  alt="Genesis 1.0"
                  className="h-9 w-auto object-contain"
                />
                <img
                  src="/assets/anveshan_club_dark.png"
                  alt="ANVESHAN"
                  className="h-10 w-10 rounded-full object-contain"
                />
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#F4A933]" />
                  <div>
                    <p className="font-bold text-[#FAF4E8]">13 – 14 March 2027</p>
                    <p className="text-[#FAF4E8]/60">24-Hour On-Campus Hackathon (IST)</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                  <div>
                    <p className="font-bold text-[#FAF4E8]">Global Academy of Technology</p>
                    <p className="text-[#FAF4E8]/60">Ideal Homes Township, RR Nagar, Bengaluru</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Event Updates */}
            <div className="rounded-sm border border-[#FAF4E8]/15 bg-[#070913] p-5">
              <p className="font-jp-brush text-xs tracking-[0.2em] text-[#F4A933]">
                お知らせ · EVENT UPDATES
              </p>
              <ul className="mt-3 space-y-3 text-xs">
                <li className="border-l-2 border-[#F4A933] pl-3">
                  <p className="font-semibold text-[#FAF4E8]">80 Squads Capacity · 3 Domains</p>
                  <p className="text-[#FAF4E8]/55">₹60,000 total prize pool across tracks.</p>
                </li>
                <li className="border-l-2 border-[#38BDF8] pl-3">
                  <p className="font-semibold text-[#FAF4E8]">On-Campus Problem Release</p>
                  <p className="text-[#FAF4E8]/55">Statements unlock at opening ceremony.</p>
                </li>
              </ul>
            </div>

            {/* Partner CTA */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPartner();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-sm border border-[#F4A933]/45 bg-[#F4A933]/10 py-3 font-sans-clean text-xs font-bold uppercase tracking-[0.18em] text-[#F4A933] transition-colors hover:bg-[#F4A933] hover:text-[#04050B] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Partner With Genesis 1.0
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
