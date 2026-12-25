import React, { useState } from 'react';

interface ResponsivePictureProps {
  desktopSrc: string;
  mobileSrc: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  style?: React.CSSProperties;
}

export const ResponsivePicture: React.FC<ResponsivePictureProps> = ({
  desktopSrc,
  mobileSrc,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  loading = 'lazy',
  fetchPriority = 'auto',
  style,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-[#160b14] via-[#0b0912] to-[#07060a] ${className}`}
        style={style}
      />
    );
  }

  return (
    <picture className={`block ${className}`} style={style}>
      <source media="(max-width: 767px)" srcSet={mobileSrc} type="image/webp" />
      <source media="(min-width: 768px)" srcSet={desktopSrc} type="image/webp" />
      <img
        src={desktopSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </picture>
  );
};
