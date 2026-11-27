import React, { useMemo } from 'react';
import { getGossamerTexture } from '../utils/gossamerCobwebTextures';

function GossamerImg({
  kind,
  variant = 0,
  className = '',
  style = {},
  lightTheme = false,
}) {
  const tex = useMemo(() => getGossamerTexture(kind, variant), [kind, variant]);

  return (
    <img
      src={tex.src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`gossamer-web-img ${lightTheme ? 'is-light-paper' : ''} ${className}`}
      style={{
        width: `${tex.width}px`,
        height: `${tex.height}px`,
        ...style,
      }}
    />
  );
}

/**
 * Minimal viewport perimeter cobweb drapes placed strictly flush against
 * 1 or 2 opposite corners (top:0; left:0 / bottom:0; right:0) at restrained opacity.
 */
export function CobwebPerimeterOverlay({
  seed = 101,
  layout = 0,
  mode = 'stage',
  lightTheme = false,
}) {
  // Strictly restrained 0.14–0.24 atmospheric opacity
  const opacityScale =
    mode === 'story' ? (lightTheme ? 0.16 : 0.24) : mode === 'archive' ? 0.24 : 0.28;
  const zIndex = mode === 'story' ? 96 : mode === 'archive' ? 82 : 7;

  // Use strictly 1 or 2 opposite corners so edges frame subtly without clutter
  const cornerSet =
    layout % 4 === 0
      ? ['tl', 'br']
      : layout % 4 === 1
      ? ['tr', 'bl']
      : layout % 4 === 2
      ? ['tl']
      : ['br'];

  return (
    <div
      className="cobweb-perimeter-layer"
      aria-hidden="true"
      style={{ zIndex }}
    >
      {cornerSet.map((corner, i) => {
        const scale = mode === 'story' ? 0.72 : mode === 'archive' ? 0.78 : 0.92;
        const flipX = corner === 'tr' || corner === 'br' ? -1 : 1;
        const flipY = corner === 'bl' || corner === 'br' ? -1 : 1;

        const posStyle =
          corner === 'tl'
            ? { top: 0, left: 0 }
            : corner === 'tr'
            ? { top: 0, right: 0 }
            : corner === 'br'
            ? { bottom: 0, right: 0 }
            : { bottom: 0, left: 0 };

        return (
          <div
            key={corner}
            className="cobweb-corner-slot"
            style={{
              ...posStyle,
              opacity: opacityScale,
            }}
          >
            <div
              className="gossamer-sway-wrap"
              style={{
                transformOrigin:
                  corner === 'tl'
                    ? 'top left'
                    : corner === 'tr'
                    ? 'top right'
                    : corner === 'br'
                    ? 'bottom right'
                    : 'bottom left',
                animationDelay: `${(i * 1.9).toFixed(1)}s`,
              }}
            >
              <GossamerImg
                kind="corner"
                variant={seed + i}
                lightTheme={lightTheme}
                style={{
                  width: `${Math.round(230 * scale)}px`,
                  height: `${Math.round(175 * scale)}px`,
                  transform: `scale(${flipX}, ${flipY})`,
                  transformOrigin: 'center center',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Single tiny ultra-fine silk wisp neatly hugging one corner of a serif headline.
 * Never floats in empty space between lines or beside text.
 */
export function HeadlineCobweb({ seed = 42, corner = 'tr' }) {
  const isLeft = corner === 'tl' || corner === 'bl';
  const posStyle =
    corner === 'tl'
      ? { top: '-6px', left: '-10px' }
      : { top: '-6px', right: '-10px' };

  return (
    <span className="headline-cobweb-anchor" style={posStyle} aria-hidden="true">
      <span className="gossamer-sway-wrap" style={{ animationDelay: `${(seed % 5) * 0.9}s` }}>
        <GossamerImg
          kind="letter"
          variant={seed}
          style={{
            width: '88px',
            height: '46px',
            opacity: 0.22,
            transform: isLeft ? 'none' : 'scaleX(-1)',
          }}
        />
      </span>
    </span>
  );
}

/**
 * Tiny low-opacity frayed wisp anchored cleanly to the corner edge of a CTA trigger.
 */
export function ButtonCobweb({ seed = 77, variant = 'right' }) {
  const isLeft = variant === 'left';
  return (
    <span
      className={`button-cobweb-overlay ${isLeft ? 'is-left' : 'is-right'}`}
      aria-hidden="true"
    >
      <span className="gossamer-sway-wrap">
        <GossamerImg
          kind="wisp"
          variant={seed}
          style={{
            width: '74px',
            height: '40px',
            opacity: 0.24,
            transform: isLeft ? 'scaleX(-1)' : 'none',
          }}
        />
      </span>
    </span>
  );
}
