export interface ScrollWorldState {
  progress: number;
  smoothProgress: number;
  velocity: number;
  chapterIndex: number;
  chapterProgress: number;
  pointerX: number;
  pointerY: number;
  clickPulse: number;
  theme: 'dark' | 'light';
}

export const scrollWorldState: ScrollWorldState = {
  progress: 0,
  smoothProgress: 0,
  velocity: 0,
  chapterIndex: 0,
  chapterProgress: 0,
  pointerX: 0,
  pointerY: 0,
  clickPulse: 0,
  theme: 'dark',
};

type AdvanceFn = (timestamp: number) => void;
let r3fAdvance: AdvanceFn | null = null;

export function registerR3FAdvance(fn: AdvanceFn | null) {
  r3fAdvance = fn;
}

export function getR3FAdvance(): AdvanceFn | null {
  return r3fAdvance;
}

let progressBarEl: HTMLDivElement | null = null;
export function registerProgressBar(el: HTMLDivElement | null) {
  progressBarEl = el;
}

export function updateProgressBar(progress: number) {
  if (!progressBarEl) return;
  progressBarEl.style.transform = `scaleX(${Math.min(Math.max(progress, 0), 1)})`;
}
