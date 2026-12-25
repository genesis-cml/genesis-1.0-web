import React from 'react';

interface JapaneseLanternProps {
  /** Vertical text rendered down the front of the red chochin lantern (e.g. "DOMAINS", "PRIZES") */
  label: string;
  /** Optional small kanji subtitle or accent */
  kanji?: string;
  /** Optional extra positioning classes */
  className?: string;
}

/**
 * Authentic ribbed red Japanese Chochin (赤提灯) hanging lantern
 * matching the Tokyo alley lantern aesthetic with black rims,
 * warm inner glow, wire hanging hook, and bold vertical black lettering.
 */
export const JapaneseLantern: React.FC<JapaneseLanternProps> = ({
  label,
  kanji,
  className = 'right-5 sm:right-12 lg:right-20',
}) => {
  const letters = Array.from(label.toUpperCase());

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-14 z-20 flex flex-col items-center select-none sm:top-16 ${className}`}
      style={{
        transformOrigin: 'top center',
        animation: 'lanternSway 5.5s ease-in-out infinite',
      }}
    >
      {/* Iron Bracket & Hanging Wire */}
      <div className="h-[2px] w-7 rounded-full bg-[#27272A] shadow-sm" />
      <div className="h-3.5 w-[2px] bg-gradient-to-b from-[#3F3F46] to-[#18181B] sm:h-5" />
      <div className="h-2.5 w-3.5 rounded-t-full border-2 border-b-0 border-[#27272A]" />

      {/* Ambient Warm Red-Gold Glow Behind Lantern */}
      <div className="relative flex flex-col items-center">
        <div className="pointer-events-none absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.34)_0%,rgba(249,115,22,0.12)_50%,transparent_72%)] blur-md" />

        {/* Top Black Lacquer Rim (Wappa) */}
        <div className="relative z-10 h-2.5 w-10 rounded-t-[4px] border-b border-white/10 bg-gradient-to-r from-[#09090B] via-[#27272A] to-[#09090B] shadow-md sm:h-3 sm:w-12" />

        {/* Ribbed Red Paper Body */}
        <div
          className="relative z-10 flex w-14 flex-col items-center justify-center overflow-hidden rounded-[18px] py-2.5 shadow-[0_10px_28px_rgba(220,38,38,0.55),inset_0_0_16px_rgba(254,240,138,0.35)] sm:w-[68px] sm:rounded-[22px] sm:py-3"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, #FB7185 0%, #EF4444 32%, #DC2626 68%, #991B1B 100%)',
          }}
        >
          {/* Horizontal Bamboo Ribbing */}
          <div
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent 0px, transparent 5px, rgba(69, 10, 10, 0.55) 5.5px, rgba(254, 202, 202, 0.2) 6.5px)',
            }}
          />

          {/* Vertical Bold Black Lettering (just like the Genesis lantern) */}
          <div className="relative z-10 flex flex-col items-center leading-[0.94]">
            {letters.map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                className="font-sans-clean text-[11px] font-black tracking-tight text-[#09090B] drop-shadow-[0_0.5px_0_rgba(255,255,255,0.25)] sm:text-[13px]"
              >
                {ch}
              </span>
            ))}
            {kanji && (
              <span className="mt-1 font-serif-editorial text-[9px] font-bold text-[#09090B]/85 sm:text-[10px]">
                {kanji}
              </span>
            )}
          </div>
        </div>

        {/* Bottom Black Lacquer Rim (Wappa) */}
        <div className="relative z-10 h-2.5 w-10 rounded-b-[4px] border-t border-white/10 bg-gradient-to-r from-[#09090B] via-[#27272A] to-[#09090B] shadow-md sm:h-3 sm:w-12" />
      </div>
    </div>
  );
};
