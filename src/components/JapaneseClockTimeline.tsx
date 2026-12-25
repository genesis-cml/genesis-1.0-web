import React, { useEffect, useState } from 'react';

interface JapaneseClockTimelineProps {
  isDark?: boolean;
  onTimelineClick?: () => void;
}

/**
 * Computes the next March 13 00:00:00 IST (+05:30) target relative to current time,
 * and returns remaining Days, Hours, Minutes, Seconds.
 */
function getIstCountdown() {
  const nowMs = Date.now();
  const istOffsetMs = 5.5 * 3600 * 1000;
  const istNow = new Date(nowMs + istOffsetMs);
  const year = istNow.getUTCFullYear();

  let targetMs = Date.UTC(year, 2, 13, 0, 0, 0) - istOffsetMs;
  if (nowMs >= targetMs) {
    targetMs = Date.UTC(year + 1, 2, 13, 0, 0, 0) - istOffsetMs;
  }

  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  return {
    days: Math.floor(diffSec / 86400),
    hours: Math.floor((diffSec % 86400) / 3600),
    minutes: Math.floor((diffSec % 3600) / 60),
    seconds: diffSec % 60,
  };
}

/**
 * Bold pitch-red & white IST countdown to March 13 with Japanese brush date
 * and colon separators (DD : HH : MM : SS).
 */
export const JapaneseClockTimeline: React.FC<JapaneseClockTimelineProps> = ({
  onTimelineClick,
}) => {
  const [state, setState] = useState(getIstCountdown);

  useEffect(() => {
    const id = window.setInterval(() => setState(getIstCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');
  const pitchRed =
    'bg-gradient-to-b from-[#FF4D4D] via-[#EF4444] to-[#991B1B] bg-clip-text text-transparent';

  const units = [
    { val: pad(state.days), lbl: 'DAYS' },
    { val: pad(state.hours), lbl: 'HRS' },
    { val: pad(state.minutes), lbl: 'MIN' },
    { val: pad(state.seconds), lbl: 'SEC' },
  ];

  return (
    <div
      data-hero-stagger
      onClick={onTimelineClick}
      role={onTimelineClick ? 'button' : undefined}
      tabIndex={onTimelineClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onTimelineClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onTimelineClick();
        }
      }}
      className={`inline-flex flex-col items-center text-center lg:items-end lg:text-right ${
        onTimelineClick ? 'cursor-pointer transition-transform hover:scale-[1.02]' : ''
      }`}
    >
      {/* Bold Pitch-Red Hanayoru Date + Japanese Accent */}
      <div className="flex flex-col items-center gap-0.5 lg:items-end">
        <span className="font-sans-clean text-[8px] font-bold tracking-[0.24em] text-[#F4A933]/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-[10px] sm:tracking-[0.28em]">
          十三日 — 十四日 · 時限
        </span>
        <p
          className={`font-hanayoru ${pitchRed} flex items-center gap-1.5 px-2 py-1.5 -mx-2 -my-1 text-xl font-bold [-webkit-text-stroke:0.6px_currentColor] leading-[1.3] tracking-[0.04em] drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)] sm:gap-2 sm:px-3 sm:py-3 sm:-mx-3 sm:-my-2 sm:text-4xl sm:font-normal sm:[-webkit-text-stroke:0px]`}
        >
          <span>13</span>
          <span className="font-sans-clean text-lg font-black sm:text-3xl">&ndash;</span>
          <span>14 MARCH</span>
        </p>
      </div>

      {/* Bold Pitch-Red Hanayoru Countdown with Animated Dual Round Dots */}
      <div className="mt-0.5 flex items-start gap-1.5 sm:mt-1 sm:gap-3">
        {units.map((u, idx) => (
          <React.Fragment key={u.lbl}>
            <div className="flex flex-col items-center">
              <span
                className={`font-hanayoru ${pitchRed} px-1 py-1 -my-1 text-xl font-bold [-webkit-text-stroke:0.6px_currentColor] leading-[1.25] tracking-wider drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] sm:px-1.5 sm:py-1.5 sm:-my-1.5 sm:text-4xl sm:font-normal sm:[-webkit-text-stroke:0px] lg:text-[2.75rem]`}
              >
                {u.val}
              </span>
              <span className="mt-0.5 font-sans-clean text-[8px] font-extrabold tracking-[0.16em] text-[#EF4444] sm:mt-1 sm:text-[10px] sm:tracking-[0.2em]">
                {u.lbl}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span
                aria-hidden="true"
                className="flex flex-col items-center justify-center gap-1 pt-1.5 sm:gap-1.5 sm:pt-3"
              >
                <span className="h-1 w-1 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse sm:h-1.5 sm:w-1.5" />
                <span
                  className="h-1 w-1 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse sm:h-1.5 sm:w-1.5"
                  style={{ animationDelay: '350ms' }}
                />
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
