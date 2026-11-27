import React, { useState } from 'react';

/**
 * Renders a Monsoon-Nocturne color-graded image with safe error fallback.
 * Never displays a broken image icon—falls back gracefully to a mist backdrop.
 */
export default function MoodImage({
  src,
  alt,
  className = '',
  style = {},
  fallbackSrc = '/assets/hero-temple-forest.jpg',
}) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  React.useEffect(() => {
    setCurrentSrc(src);
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        aria-label={alt}
        className={className}
        style={{
          ...style,
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(21,39,37,0.85) 0%, rgba(16,25,26,0.92) 55%, #090e0f 100%)',
        }}
      />
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      style={style}
      onError={() => {
        if (currentSrc !== fallbackSrc && fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}
