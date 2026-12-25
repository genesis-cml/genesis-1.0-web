import React from 'react';

interface GatLogoProps {
  compact?: boolean;
}

/**
 * Official Global Academy of Technology (GAT) institutional logo downloaded from gat.ac.in.
 */
export const GatLogo: React.FC<GatLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className="bg-white/95 px-2.5 py-1.5 rounded-sm shadow-sm border border-black/10 flex items-center">
        <img
          src="/assets/college/gat_logo.webp"
          alt="Global Academy of Technology — 25 Years"
          className={compact ? 'h-7 w-auto object-contain' : 'h-12 sm:h-14 w-auto object-contain'}
        />
      </div>
    </div>
  );
};
