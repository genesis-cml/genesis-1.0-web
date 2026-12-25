import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { GENESIS_CONFIG } from '../config/genesisConfig';
import { getR3FAdvance, scrollWorldState, updateProgressBar } from '../state/scrollStore';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

export function scrollToSection(id: string, immediate = false) {
  const el = document.getElementById(id);
  if (!el) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (activeLenis && !prefersReduced) {
    activeLenis.scrollTo(el, {
      offset: 0,
      immediate,
      duration: immediate ? 0 : 1.25,
    });
  } else {
    el.scrollIntoView({ behavior: immediate || prefersReduced ? 'auto' : 'smooth', block: 'start' });
  }
}

export function useSingleClockScroll(onChapterChange: (idx: number) => void) {
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const updateChapterFromProgress = (prog: number) => {
      const chapters = GENESIS_CONFIG.chapters;
      let foundIdx = 0;
      for (let i = 0; i < chapters.length; i++) {
        if (prog >= chapters[i].startPct) foundIdx = i;
      }
      if (scrollWorldState.chapterIndex !== foundIdx) {
        scrollWorldState.chapterIndex = foundIdx;
        onChapterChange(foundIdx);
      }
      const ch = chapters[foundIdx];
      const span = Math.max(ch.endPct - ch.startPct, 0.01);
      scrollWorldState.chapterProgress = Math.min(Math.max((prog - ch.startPct) / span, 0), 1);
    };

    const onPointerMove = (e: PointerEvent) => {
      scrollWorldState.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      scrollWorldState.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    if (prefersReduced) {
      const onNativeScroll = () => {
        const maxH = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        const prog = Math.min(Math.max(window.scrollY / maxH, 0), 1);
        scrollWorldState.progress = prog;
        scrollWorldState.smoothProgress = prog;
        updateProgressBar(prog);
        updateChapterFromProgress(prog);
      };
      onNativeScroll();
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', onNativeScroll);
        window.removeEventListener('pointermove', onPointerMove);
      };
    }

    // Lenis with autoRaf OFF (driven strictly by gsap.ticker)
    const lenis = new Lenis({
      autoRaf: false,
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
    });
    activeLenis = lenis;

    lenis.on('scroll', (e) => {
      const prog = typeof e.progress === 'number' ? Math.min(Math.max(e.progress, 0), 1) : 0;
      scrollWorldState.progress = prog;
      scrollWorldState.velocity = e.velocity || 0;
      updateProgressBar(prog);
      updateChapterFromProgress(prog);
      ScrollTrigger.update();
    });

    // Single Clock: Lenis -> ScrollTrigger -> R3F advance(time)
    const tick = (time: number) => {
      lenis.raf(time * 1000);
      const adv = getR3FAdvance();
      if (adv) adv(performance.now());
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      gsap.ticker.remove(tick);
      lenis.destroy();
      activeLenis = null;
    };
  }, [onChapterChange]);
}
