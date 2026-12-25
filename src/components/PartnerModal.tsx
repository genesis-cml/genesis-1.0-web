import React, { useState } from 'react';
import { Building2, CheckCircle2, Mail, Send, X } from 'lucide-react';

interface PartnerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PartnerModal: React.FC<PartnerModalProps> = ({ isOpen, onClose }) => {
  const [orgName, setOrgName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [tier, setTier] = useState('Title Patron');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !contactName.trim() || !email.trim()) return;
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setOrgName('');
    setContactName('');
    setEmail('');
    setMessage('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-modal-title"
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={resetAndClose}
      className="fixed inset-0 z-[120] flex items-end justify-center bg-[#03040A]/80 p-0 backdrop-blur-md sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full overflow-y-auto overscroll-contain border border-[#F4A933]/45 bg-[#070812] text-[#FAF4E8] shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:max-w-lg sm:rounded-sm"
      >
        {/* Top Gold Takumi Accent Bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#B45309] via-[#F4A933] to-[#FACC15]" />

        {/* Subtle radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-[#F4A933]/12 blur-3xl"
        />

        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close partner inquiry form"
            className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-[#FAF4E8]/20 text-[#FAF4E8]/75 transition-colors hover:border-[#F4A933] hover:text-[#F4A933] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {submitted ? (
            <div className="space-y-5 py-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F4A933]/45 bg-[#F4A933]/10 px-3 py-1 font-sans-clean text-[11px] font-bold uppercase tracking-[0.2em] text-[#F4A933]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Inquiry Received · 受付完了
              </div>

              <h3 id="partner-modal-title" className="font-serif-editorial text-3xl font-bold text-[#FAF4E8]">
                Thank You, {orgName}
              </h3>

              <p className="font-sans-clean text-sm leading-relaxed text-[#FAF4E8]/80">
                Our organizing team at <strong className="text-[#FAF4E8]">GAT Bengaluru</strong> will
                reach out to <span className="text-[#F4A933] underline">{email}</span> regarding{' '}
                <strong className="text-[#FACC15]">{tier}</strong> partnership for GENESIS 1.0.
              </p>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full bg-[#F4A933] py-3 font-sans-clean text-xs font-extrabold uppercase tracking-[0.2em] text-[#050814] transition-colors hover:bg-[#FACC15] cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-jp-brush text-xs tracking-[0.22em] text-[#F4A933]">
                    PATRON · 協賛
                  </span>
                  <span className="text-[#FAF4E8]/25">·</span>
                  <span className="font-sans-clean text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FAF4E8]/60">
                    GENESIS 1.0
                  </span>
                </div>

                <h3 id="partner-modal-title" className="font-serif-editorial mt-2 text-2xl font-bold text-[#FAF4E8] sm:text-3xl">
                  Partner With Us
                </h3>
                <p className="font-sans-clean mt-1.5 text-sm text-[#FAF4E8]/70">
                  Collaborate with 80+ student engineering squads through mentorship, tooling, or track patronage.
                </p>
              </div>

              <div>
                <label
                  htmlFor="partner-org"
                  className="mb-1.5 flex items-center gap-1.5 font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#F4A933]" />
                  Organization / Company
                </label>
                <input
                  id="partner-org"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Company or Organization name"
                  className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3.5 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#F4A933]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="partner-contact"
                    className="mb-1.5 block font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                  >
                    Your Name
                  </label>
                  <input
                    id="partner-contact"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Full name"
                    className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3.5 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#F4A933]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="partner-tier"
                    className="mb-1.5 block font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                  >
                    Partnership Tier
                  </label>
                  <select
                    id="partner-tier"
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3 font-sans-clean text-sm text-[#FAF4E8] outline-none transition-colors focus:border-[#F4A933]"
                  >
                    <option value="Title Patron">Title Patron</option>
                    <option value="Domain Partner">Domain Partner</option>
                    <option value="Infra & Tooling Ally">Infra &amp; Tooling Ally</option>
                    <option value="Community Partner">Community Partner</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="partner-email"
                  className="mb-1.5 flex items-center gap-1.5 font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                >
                  <Mail className="h-3.5 w-3.5 text-[#F4A933]" />
                  Work Email
                </label>
                <input
                  id="partner-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="h-11 w-full rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] px-3.5 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#F4A933]"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-msg"
                  className="mb-1.5 block font-sans-clean text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF4E8]/75"
                >
                  How Would You Like to Collaborate?
                </label>
                <textarea
                  id="partner-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Track sponsorship, mentorship, hardware kits, cloud credits..."
                  className="w-full resize-none rounded-sm border border-[#FAF4E8]/15 bg-[#0C0F1D] p-3 font-sans-clean text-sm text-[#FAF4E8] placeholder-[#FAF4E8]/35 outline-none transition-colors focus:border-[#F4A933]"
                />
              </div>

              <button
                type="submit"
                className="group relative mt-2 flex w-full items-center justify-center gap-2 py-3.5 transition-transform hover:scale-[1.01] cursor-pointer"
              >
                <svg
                  viewBox="0 0 380 60"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_4px_16px_rgba(244,169,51,0.38)]"
                >
                  <path
                    d="M12,12 C90,5 270,7 368,11 C376,12 375,30 370,42 C362,53 280,55 185,53 C90,52 16,56 8,44 C3,34 4,15 12,12 Z"
                    fill="#F4A933"
                  />
                </svg>
                <span className="relative z-10 inline-flex items-center gap-2 font-jp-brush text-lg tracking-[0.06em] text-[#050814]">
                  <Send className="h-4 w-4" />
                  Send Partnership Inquiry
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
