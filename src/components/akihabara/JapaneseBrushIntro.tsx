import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface JapaneseBrushIntroProps {
  onComplete: () => void;
}

const TITLE_CHARS = ['G', 'E', 'N', 'E', 'S', 'I', 'S'];

export const JapaneseBrushIntro: React.FC<JapaneseBrushIntroProps> = ({ onComplete }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => {
        setVisible(false);
      },
      reduced ? 500 : 3400
    );

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="japanese-brush-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-[#04050B] px-4 select-none"
        >
          {/* Authentic Japanese Background with slow cinematic zoom */}
          <motion.img
            src="/assets/environments/pexels_fushimi_inari_night.webp"
            alt="Japanese Shrine Torii Night"
            initial={{ scale: 1.1, opacity: 0.25 }}
            animate={{ scale: 1.02, opacity: 0.44 }}
            transition={{ duration: 3.4, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />

          {/* Sumi-e ink vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(127,29,29,0.14) 0%, rgba(4,5,11,0.72) 55%, rgba(4,5,11,0.96) 100%)',
            }}
          />

          {/* Traditional Japanese vertical kanji watermark */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 0.22, y: 0 }}
            transition={{ duration: 1, delay: 0.25 }}
            className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 font-serif-editorial text-lg tracking-[0.45em] text-[#FAF4E8] sm:right-10 sm:text-2xl"
            style={{ writingMode: 'vertical-rl' }}
          >
            創世・匠の技
          </motion.div>

          {/* Top Logos Row: GAT | 25 Years · Genesis · ANVESHAN */}
          <motion.div
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.12, ease: 'easeOut' }}
            className="relative z-10 mb-8 flex flex-wrap items-center justify-center gap-3 sm:mb-12 sm:gap-7"
          >
            <div className="flex items-center gap-2 sm:gap-3.5">
              <img
                src="/assets/college/gat_part_left.png"
                alt="Global Academy of Technology"
                className="h-8 w-auto object-contain sm:h-16"
              />
              <div className="h-7 w-[1.5px] bg-gradient-to-b from-transparent via-[#F4A933] to-transparent sm:h-14" />
              <img
                src="/assets/college/gat_part_right.png"
                alt="25 Next Years"
                className="h-8 w-auto object-contain sm:h-16"
              />
            </div>

            <img
              src="/assets/genesis_logo_dark.png"
              alt="Genesis 1.0 Logo"
              className="h-7 w-auto object-contain sm:h-14"
            />

            <img
              src="/assets/anveshan_club_dark.png"
              alt="ANVESHAN — CSE (AI & ML) Club"
              className="h-8 w-8 rounded-full object-contain drop-shadow-[0_0_14px_rgba(168,85,247,0.5)] sm:h-14 sm:w-14"
            />
          </motion.div>

          {/* Centerpiece: Live Moving Painter Brush + Clean Brush Shade + Handwritten GENESIS */}
          <div className="relative z-10 flex items-center justify-center px-8 py-6 sm:px-16 sm:py-8">
            {/* Clean Painter Brush Stroke Shade painted left-to-right */}
            <motion.svg
              viewBox="0 0 640 130"
              preserveAspectRatio="none"
              aria-hidden="true"
              initial={{ clipPath: 'inset(0 100% 0 0)' }}
              animate={{ clipPath: 'inset(0 0% 0 0)' }}
              transition={{ duration: 0.95, delay: 0.25, ease: [0.32, 0.08, 0.24, 1] }}
              className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_12px_30px_rgba(0,0,0,0.7)]"
            >
              <defs>
                <linearGradient id="cleanBrushShade" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1E1B2E" stopOpacity="0.9" />
                  <stop offset="35%" stopColor="#4C1D24" stopOpacity="0.93" />
                  <stop offset="72%" stopColor="#7F1D1D" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#1C1917" stopOpacity="0.82" />
                </linearGradient>
              </defs>
              <path
                d="M24,44 C150,24 460,22 612,40 C628,42 630,68 616,86 C540,108 180,114 26,96 C8,94 6,50 24,44 Z"
                fill="url(#cleanBrushShade)"
              />
              <path
                d="M4,66 L48,56 M584,96 L632,84"
                stroke="#991B1B"
                strokeOpacity="0.65"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </motion.svg>

            {/* Real Animated Japanese Calligraphy Brush (筆) painting the stroke then writing GENESIS */}
            <motion.div
              aria-hidden="true"
              initial={{ left: '2%', top: '38%', opacity: 0, rotate: -18, scale: 0.95 }}
              animate={{
                left: ['2%', '96%', '8%', '92%'],
                top: ['42%', '36%', '48%', '44%'],
                rotate: [-16, -24, -14, -22],
                opacity: [0, 1, 1, 1, 0],
              }}
              transition={{
                duration: 2.35,
                delay: 0.18,
                times: [0, 0.42, 0.5, 0.92, 1],
                ease: 'easeInOut',
              }}
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full"
            >
              <svg
                width="68"
                height="112"
                viewBox="0 0 68 112"
                fill="none"
                className="drop-shadow-[0_10px_18px_rgba(0,0,0,0.8)]"
              >
                {/* Bamboo / Lacquer Brush Handle */}
                <path
                  d="M36 4 L43 56 L31 58 L28 6 Z"
                  fill="url(#brushHandle)"
                  stroke="#D4A373"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                {/* Gold/Brass Ferrule */}
                <rect x="29" y="55" width="14" height="10" rx="2" fill="#F4A933" />
                {/* Tapered Ink-Loaded Bristles */}
                <path
                  d="M29 65 C25 76 23 90 30 107 C32 110 34 110 36 105 C42 90 44 76 43 65 Z"
                  fill="url(#brushBristles)"
                />
                {/* Wet Crimson-Ink Tip */}
                <path
                  d="M28 92 C29 99 30 105 32 108 C34 109 35 104 38 94 Z"
                  fill="#DC2626"
                />
                <defs>
                  <linearGradient id="brushHandle" x1="28" y1="6" x2="43" y2="58" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#451A03" />
                    <stop offset="50%" stopColor="#78350F" />
                    <stop offset="100%" stopColor="#291206" />
                  </linearGradient>
                  <linearGradient id="brushBristles" x1="28" y1="65" x2="40" y2="108" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E7E5E4" />
                    <stop offset="55%" stopColor="#78716C" />
                    <stop offset="100%" stopColor="#1C1917" />
                  </linearGradient>
                </defs>
              </svg>
            </motion.div>

            {/* Handwritten GENESIS revealed stroke-by-stroke across the painted shade */}
            <div className="relative z-20 flex items-center gap-2.5 sm:gap-3.5">
              <h1
                aria-label="GENESIS"
                className="font-jp-brush flex items-baseline whitespace-nowrap text-[clamp(2.1rem,8.5vw,5rem)] font-normal leading-[1.3] tracking-[0.05em] sm:text-[5rem]"
              >
                {TITLE_CHARS.map((ch, idx) => (
                  <motion.span
                    key={`${ch}-${idx}`}
                    initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.25 }}
                    animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
                    transition={{
                      duration: 0.22,
                      delay: 1.28 + idx * 0.14,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="genesis-shimmer-dark-theme inline-block px-0.5 py-2 -my-2"
                  >
                    {ch}
                  </motion.span>
                ))}
              </h1>

              {/* Traditional Red Hanko Seal Stamp */}
              <motion.div
                aria-hidden="true"
                initial={{ scale: 2.2, opacity: 0, rotate: -18 }}
                animate={{ scale: 1, opacity: 1, rotate: -4 }}
                transition={{
                  type: 'spring',
                  stiffness: 340,
                  damping: 18,
                  delay: 2.35,
                }}
                className="ml-1 hidden h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#EF4444] bg-[#7F1D1D]/70 font-serif-editorial text-xl font-bold text-[#FAF4E8] shadow-[0_0_18px_rgba(239,68,68,0.5)] sm:flex"
              >
                創
              </motion.div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            className="relative z-10 mt-12 font-sans-clean text-[11px] uppercase tracking-[0.26em] text-white/60 transition-colors hover:text-white cursor-pointer"
          >
            Skip Intro →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
