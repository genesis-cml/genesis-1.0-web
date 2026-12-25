import React, { useEffect, useRef } from 'react';
import { scrollWorldState } from '../../state/scrollStore';

export type AkihabaraTheme = 'night' | 'day';

interface BlenderSequenceCanvasProps {
  theme: AkihabaraTheme;
}

/**
 * Hardware-accelerated all-intra (-g 1) MP4 scrub stage for buttery-smooth
 * scroll-linked walking through the 40m Akihabara street with zero scrim layers.
 */
export const BlenderSequenceCanvas: React.FC<BlenderSequenceCanvasProps> = ({ theme }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const src =
    theme === 'night'
      ? '/world/akihabara_night_scrub.mp4'
      : '/world/akihabara_day_scrub.mp4';

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prevTime = video.currentTime || 0;
    video.pause();
    video.load();

    const onLoaded = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = Math.min(prevTime, video.duration - 0.04);
      }
    };
    video.addEventListener('loadedmetadata', onLoaded, { once: true });
    return () => video.removeEventListener('loadedmetadata', onLoaded);
  }, [src]);

  useEffect(() => {
    let rafId = 0;
    let smoothPx = 0;
    let smoothPy = 0;

    const renderLoop = () => {
      scrollWorldState.smoothProgress +=
        (scrollWorldState.progress - scrollWorldState.smoothProgress) * 0.14;
      smoothPx += (scrollWorldState.pointerX - smoothPx) * 0.08;
      smoothPy += (scrollWorldState.pointerY - smoothPy) * 0.08;

      const video = videoRef.current;
      if (video && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0) {
        const targetTime = Math.min(
          video.duration - 0.034,
          Math.max(0, scrollWorldState.smoothProgress * (video.duration - 0.034))
        );
        if (!video.seeking && Math.abs(video.currentTime - targetTime) > 0.012) {
          video.currentTime = targetTime;
        }
      }

      if (wrapRef.current) {
        wrapRef.current.style.transform = `scale(1.03) translate3d(${(-smoothPx * 8).toFixed(1)}px, ${(-smoothPy * 5).toFixed(1)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(renderLoop);
    };

    rafId = window.requestAnimationFrame(renderLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050712]" aria-hidden="true">
      <div ref={wrapRef} className="h-full w-full will-change-transform">
        <video
          ref={videoRef}
          src={src}
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
};
