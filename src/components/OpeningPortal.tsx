import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';

gsap.registerPlugin(useGSAP);

interface OpeningPortalProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const OpeningPortal: React.FC<OpeningPortalProps> = ({ isOpen, onComplete }) => {
  const portalRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useGSAP(
    () => {
      if (!isOpen || !portalRef.current) return;

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        onComplete();
        return;
      }

      const tl = gsap.timeline({ onComplete: () => onComplete() });
      tlRef.current = tl;

      tl.from('.shoji-seal', {
        scale: 0.9,
        opacity: 0,
        duration: 0.45,
        ease: 'power2.out',
      })
        .to('.shoji-seal', {
          opacity: 0,
          scale: 1.08,
          duration: 0.35,
          delay: 0.55,
          ease: 'power2.in',
        })
        .to(
          '.shoji-left',
          {
            xPercent: -102,
            duration: 1.15,
            ease: 'power3.inOut',
          },
          '-=0.1'
        )
        .to(
          '.shoji-right',
          {
            xPercent: 102,
            duration: 1.15,
            ease: 'power3.inOut',
          },
          '<'
        )
        .to(portalRef.current, { opacity: 0, duration: 0.25 }, '-=0.2');
    },
    { scope: portalRef, dependencies: [isOpen] }
  );

  if (!isOpen) return null;

  const fastEnter = () => {
    if (tlRef.current) {
      tlRef.current.timeScale(2.8);
    } else {
      onComplete();
    }
  };

  return (
    <div
      ref={portalRef}
      role="dialog"
      aria-label="Genesis 1.0 Shoji Screen"
      className="fixed inset-0 z-[70] overflow-hidden flex items-center justify-center"
    >
      {/* Left Shoji Sliding Paper Door */}
      <div className="shoji-left fixed inset-y-0 left-0 w-1/2 bg-[var(--bg-void)] shoji-grid border-r-4 border-[var(--text-primary)] flex items-center justify-end pr-6 sm:pr-12">
        <div className="w-[2px] h-full bg-[var(--accent-gold)]/40" />
      </div>

      {/* Right Shoji Sliding Paper Door */}
      <div className="shoji-right fixed inset-y-0 right-0 w-1/2 bg-[var(--bg-void)] shoji-grid border-l-4 border-[var(--text-primary)] flex items-center justify-start pl-6 sm:pl-12">
        <div className="w-[2px] h-full bg-[var(--accent-gold)]/40" />
      </div>

      {/* Center Hanko Seal & Brand */}
      <div className="shoji-seal relative z-10 text-center space-y-5 px-6">
        <div className="flex justify-center">
          <span className="hanko-seal text-3xl sm:text-4xl px-3.5 py-2.5">創世</span>
        </div>
        <h2 className="font-serif-jp text-4xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)]">
          GENESIS <span className="italic text-[var(--accent-vermilion)]">1.0</span>
        </h2>
        <div>
          <button type="button" onClick={fastEnter} className="btn-genesis-primary">
            Enter
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
