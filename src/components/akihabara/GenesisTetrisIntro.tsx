import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface GenesisTetrisIntroProps {
  onComplete: () => void;
}

interface TetrominoPiece {
  id: string;
  grad: string;
  glow: string;
  cells: [number, number][]; // [row, col]
  startX: number;
  startY: number;
  startRot: number;
  delay: number;
}

interface LetterDef {
  cols: number;
  pieces: TetrominoPiece[];
}

// Refined Genesis Japanese-Sunset & Electric-Aqua Jewel Palette
const P = {
  gold:    { grad: 'linear-gradient(135deg, #FEF08A 0%, #EAB308 100%)', glow: 'rgba(234,179,8,0.45)' },
  aqua:    { grad: 'linear-gradient(135deg, #67E8F9 0%, #0284C7 100%)', glow: 'rgba(56,189,248,0.45)' },
  crimson: { grad: 'linear-gradient(135deg, #FDA4AF 0%, #E11D48 100%)', glow: 'rgba(244,63,94,0.45)' },
  violet:  { grad: 'linear-gradient(135deg, #D8B4FE 0%, #7E22CE 100%)', glow: 'rgba(168,85,247,0.45)' },
  amber:   { grad: 'linear-gradient(135deg, #FED7AA 0%, #EA580C 100%)', glow: 'rgba(249,115,22,0.45)' },
  indigo:  { grad: 'linear-gradient(135deg, #93C5FD 0%, #2563EB 100%)', glow: 'rgba(59,130,246,0.45)' },
};

const LETTERS: Record<string, LetterDef> = {
  G: {
    cols: 5,
    pieces: [
      { id: 'g-bot', ...P.gold,    cells: [[4,1],[4,2],[4,3],[3,0],[3,4]], startX: -36, startY: -220, startRot: 90,  delay: 0.25 },
      { id: 'g-mid', ...P.aqua,    cells: [[2,0],[1,0],[2,2],[2,3],[2,4]], startX: 44,  startY: -260, startRot: -90, delay: 0.45 },
      { id: 'g-top', ...P.crimson, cells: [[0,1],[0,2],[0,3],[0,4]],       startX: -24, startY: -300, startRot: 180, delay: 0.65 },
    ],
  },
  E: {
    cols: 4,
    pieces: [
      { id: 'e-bot', ...P.crimson, cells: [[4,0],[4,1],[4,2],[4,3],[3,0]], startX: 30,  startY: -220, startRot: -90, delay: 0.30 },
      { id: 'e-mid', ...P.gold,    cells: [[2,0],[2,1],[2,2],[1,0]],       startX: -40, startY: -260, startRot: 90,  delay: 0.50 },
      { id: 'e-top', ...P.indigo,  cells: [[0,0],[0,1],[0,2],[0,3]],       startX: 25,  startY: -300, startRot: 90,  delay: 0.70 },
    ],
  },
  N: {
    cols: 5,
    pieces: [
      { id: 'n-l', ...P.amber,  cells: [[4,0],[3,0],[2,0],[1,0],[0,0]], startX: -45, startY: -240, startRot: 90,  delay: 0.35 },
      { id: 'n-d', ...P.aqua,   cells: [[1,1],[2,2],[3,3]],             startX: 0,   startY: -280, startRot: -90, delay: 0.55 },
      { id: 'n-r', ...P.violet, cells: [[4,4],[3,4],[2,4],[1,4],[0,4]], startX: 45,  startY: -310, startRot: -90, delay: 0.75 },
    ],
  },
  S: {
    cols: 4,
    pieces: [
      { id: 's-bot', ...P.aqua,    cells: [[4,0],[4,1],[4,2],[3,3]], startX: -32, startY: -220, startRot: 90,  delay: 0.40 },
      { id: 's-mid', ...P.gold,    cells: [[2,1],[2,2],[1,0]],       startX: 38,  startY: -260, startRot: -90, delay: 0.60 },
      { id: 's-top', ...P.crimson, cells: [[0,1],[0,2],[0,3]],       startX: -20, startY: -300, startRot: 180, delay: 0.80 },
    ],
  },
  I: {
    cols: 3,
    pieces: [
      { id: 'i-bot', ...P.indigo, cells: [[4,0],[4,1],[4,2],[3,1]],       startX: 28,  startY: -230, startRot: 90,  delay: 0.45 },
      { id: 'i-top', ...P.aqua,   cells: [[2,1],[1,1],[0,0],[0,1],[0,2]], startX: -28, startY: -290, startRot: -90, delay: 0.68 },
    ],
  },
  '1': {
    cols: 3,
    pieces: [
      { id: '1-bot', ...P.amber, cells: [[4,0],[4,1],[4,2],[3,1]], startX: -30, startY: -230, startRot: -90, delay: 0.55 },
      { id: '1-top', ...P.gold,  cells: [[2,1],[1,0],[1,1],[0,1]], startX: 30,  startY: -290, startRot: 90,  delay: 0.78 },
    ],
  },
  '.': {
    cols: 1,
    pieces: [
      { id: 'dot', ...P.crimson, cells: [[4,0]], startX: 0, startY: -250, startRot: 180, delay: 0.72 },
    ],
  },
  '0': {
    cols: 4,
    pieces: [
      { id: '0-bot', ...P.aqua,   cells: [[4,1],[4,2],[3,0],[3,3]], startX: 35,  startY: -230, startRot: 90,  delay: 0.60 },
      { id: '0-mid', ...P.violet, cells: [[2,0],[2,3],[1,0],[1,3]], startX: -35, startY: -275, startRot: -90, delay: 0.80 },
      { id: '0-top', ...P.gold,   cells: [[0,1],[0,2]],             startX: 20,  startY: -320, startRot: 90,  delay: 0.96 },
    ],
  },
};

const WORD = ['G', 'E', 'N', 'E', 'S', 'I', 'S', ' ', '1', '.', '0'];

export const GenesisTetrisIntro: React.FC<GenesisTetrisIntroProps> = ({ onComplete }) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, reduced ? 450 : 3500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="genesis-tetris-intro"
          initial={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.07, filter: 'blur(8px)' }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#050711] px-4 text-white"
        >
          {/* Ambient radial glow */}
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: [0.3, 1.25, 1.05], opacity: [0, 0.45, 0.28] }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            className="pointer-events-none absolute h-[540px] w-[540px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(250,204,21,0.22) 0%, rgba(56,189,248,0.26) 45%, rgba(225,29,72,0.16) 75%, transparent 100%)',
            }}
          />

          {/* Logos Row: GAT Globe + Name, Silver 25 Next Years Crest, Genesis 1.0, Round ANVESHAN Club */}
          <div className="relative z-10 mb-8 flex flex-wrap items-center justify-center gap-4 sm:gap-7">
            <motion.div
              initial={{ x: -55, opacity: 0, scale: 0.88 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.12, type: 'spring', stiffness: 190, damping: 18 }}
              className="flex items-center gap-3"
            >
              <img
                src="/assets/college/gat_part_left.png"
                alt="Global Academy of Technology"
                className="h-14 w-auto object-contain drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)] sm:h-20"
              />
              <div className="h-12 w-px bg-gradient-to-b from-transparent via-[#FACC15]/70 to-transparent sm:h-16" />
              <img
                src="/assets/college/gat_part_right.png"
                alt="25 Next Years Silver Jubilee"
                className="h-14 w-auto object-contain drop-shadow-[0_0_12px_rgba(255,255,255,0.25)] sm:h-20"
              />
            </motion.div>

            <motion.div
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.4, delay: 0.35 }}
              className="hidden h-12 w-px bg-white/25 sm:block"
            />

            <motion.img
              src="/assets/genesis_logo_dark.png"
              alt="Genesis 1.0 Logo"
              initial={{ y: -28, opacity: 0, scale: 0.85 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.25, type: 'spring', stiffness: 200, damping: 18 }}
              className="h-12 w-auto object-contain sm:h-16"
            />

            <motion.img
              src="/assets/anveshan_club_dark.png"
              alt="ANVESHAN — CSE (AI & ML) Club"
              initial={{ x: 55, opacity: 0, scale: 0.8, rotate: -45 }}
              animate={{ x: 0, opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.7, delay: 0.35, type: 'spring', stiffness: 190, damping: 16 }}
              className="h-14 w-14 rounded-full object-contain drop-shadow-[0_0_16px_rgba(168,85,247,0.55)] sm:h-18 sm:w-18"
            />
          </div>

          {/* Real Tetris Tetromino Pieces Dropping, Rotating & Locking Together into GENESIS 1.0 */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5" aria-label="GENESIS 1.0">
            {WORD.map((ch, idx) => {
              if (ch === ' ') return <div key={`sp-${idx}`} className="w-3 sm:w-5" />;
              const def = LETTERS[ch];
              return (
                <div
                  key={`${ch}-${idx}`}
                  className="relative"
                  style={{
                    width: `calc(${def.cols} * var(--cell-sz))`,
                    height: `calc(5 * var(--cell-sz))`,
                    ['--cell-sz' as string]: 'clamp(10px, 2.2vw, 17px)',
                  }}
                >
                  {def.pieces.map((piece) => (
                    <motion.div
                      key={piece.id}
                      initial={{ x: piece.startX, y: piece.startY, rotate: piece.startRot, opacity: 0 }}
                      animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                      transition={{
                        type: 'spring',
                        stiffness: 260,
                        damping: 20,
                        delay: piece.delay + idx * 0.04,
                      }}
                      className="absolute inset-0"
                    >
                      {piece.cells.map(([r, c]) => (
                        <div
                          key={`${r}-${c}`}
                          className="absolute rounded-[2px]"
                          style={{
                            top: `calc(${r} * var(--cell-sz))`,
                            left: `calc(${c} * var(--cell-sz))`,
                            width: 'calc(var(--cell-sz) - 1px)',
                            height: 'calc(var(--cell-sz) - 1px)',
                            backgroundImage: piece.grad,
                            border: '1.5px solid rgba(5,7,17,0.88)',
                            boxShadow: `inset 2px 2px 0 rgba(255,255,255,0.52), inset -2px -2px 0 rgba(0,0,0,0.32), 0 0 10px ${piece.glow}`,
                          }}
                        />
                      ))}
                    </motion.div>
                  ))}
                </div>
              );
            })}

            {/* Tetris Line-Clear Energy Flash across GENESIS 1.0 when locked */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: [0, 1.06, 1.06], opacity: [0, 0.95, 0] }}
              transition={{ duration: 0.55, delay: 1.55, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 bg-gradient-to-r from-transparent via-[#FACC15] to-transparent blur-sm"
            />
          </div>

          {/* Kinetic Tagline */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.7 }}
            className="relative z-10 mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center font-sans-clean text-xs font-bold uppercase tracking-[0.22em] sm:text-sm"
          >
            <span className="text-[#38BDF8]">24 HR HACKATHON</span>
            <span className="text-white/40">·</span>
            <span className="text-[#FACC15]">₹60,000 PRIZE POOL</span>
            <span className="text-white/40">·</span>
            <span className="text-white/90">ANVESHAN · GAT</span>
          </motion.div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            className="relative z-10 mt-8 font-sans-clean text-[11px] uppercase tracking-[0.22em] text-white/55 hover:text-white cursor-pointer"
          >
            Skip Intro →
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
