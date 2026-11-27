import React, { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [role="menuitem"], .asymmetric-plate';

/**
 * Nilavilakku Torch & Custom Antique Brass Oil-Lamp Cursor
 * - Desktop fine-pointer only (@media (hover: hover) and (pointer: fine))
 * - Zero-lag SVG oil lamp positioned so the flame tip aligns strictly with (clientX, clientY)
 * - Smooth RAF-damped large warm-amber radial light pool trailing organically behind
 */
export default function NilavilakkuCursorGlow({
  isStoryOpen = false,
  storyMistTheme = false,
}) {
  const glowRef = useRef(null);
  const lampRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => {
      const active = fineHover.matches && !reduced.matches;
      setEnabled(active);
      document.documentElement.classList.toggle('has-nilavilakku-cursor', active);
    };

    update();
    fineHover.addEventListener?.('change', update);
    reduced.addEventListener?.('change', update);

    return () => {
      document.documentElement.classList.remove('has-nilavilakku-cursor');
      fineHover.removeEventListener?.('change', update);
      reduced.removeEventListener?.('change', update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const glowEl = glowRef.current;
    const lampEl = lampRef.current;
    if (!lampEl) return undefined;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.5;
    let currentX = targetX;
    let currentY = targetY;
    let hasPointerMoved = false;

    const placeLampInstant = (x, y) => {
      // Flame tip in SVG viewBox (0 0 32 34) sits at (4, 3); offset aligns tip directly on (x, y)
      lampEl.style.transform = `translate3d(${(x - 4).toFixed(1)}px, ${(y - 3).toFixed(1)}px, 0)`;
    };

    const setInteractiveState = (target) => {
      const isHoveringTarget =
        target && typeof target.closest === 'function' && Boolean(target.closest(INTERACTIVE_SELECTOR));
      lampEl.classList.toggle('is-interactive', isHoveringTarget);
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      targetX = e.clientX;
      targetY = e.clientY;
      hasPointerMoved = true;
      lampEl.classList.add('is-visible');
      placeLampInstant(e.clientX, e.clientY);
      setInteractiveState(e.target);
    };

    const onPointerDown = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      lampEl.classList.add('is-pressed');
    };

    const onPointerUp = () => {
      lampEl.classList.remove('is-pressed');
    };

    const onLeave = () => {
      lampEl.classList.remove('is-visible');
      lampEl.classList.remove('is-pressed');
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);

    let rafId = null;
    const tick = (now) => {
      if (glowEl) {
        currentX += (targetX - currentX) * 0.095;
        currentY += (targetY - currentY) * 0.095;

        const flicker =
          1 +
          Math.sin(now * 0.0041) * 0.045 +
          Math.sin(now * 0.0117 + 1.3) * 0.025;

        const baseFade = hasPointerMoved ? 1 : 0.45;
        const storyScale = isStoryOpen ? (storyMistTheme ? 0 : 0.45) : 1;
        const alphaCore = (0.115 * flicker * baseFade * storyScale).toFixed(4);
        const alphaMid = (0.042 * flicker * baseFade * storyScale).toFixed(4);
        const radius = Math.round(310 * (0.98 + flicker * 0.02));

        glowEl.style.background = `radial-gradient(${radius}px circle at ${currentX.toFixed(
          1
        )}px ${currentY.toFixed(
          1
        )}px, rgba(218, 152, 74, ${alphaCore}) 0%, rgba(180, 118, 56, ${alphaMid}) 42%, transparent 100%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled, isStoryOpen, storyMistTheme]);

  if (!enabled) return null;

  return (
    <>
      {!(isStoryOpen && storyMistTheme) && (
        <div
          ref={glowRef}
          aria-hidden="true"
          className="nilavilakku-cursor-glow"
          style={{ zIndex: isStoryOpen ? 93 : 8 }}
        />
      )}

      <div
        ref={lampRef}
        aria-hidden="true"
        className={`nilavilakku-lamp-cursor ${isStoryOpen && storyMistTheme ? 'is-mist-theme' : ''}`}
      >
        <svg
          width="30"
          height="32"
          viewBox="0 0 32 34"
          fill="none"
          className="nilavilakku-lamp-svg"
        >
          <defs>
            <radialGradient id="nilavilakku-halo" cx="0.22" cy="0.2" r="0.55">
              <stop offset="0%" stopColor="#ffd788" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#d68c3e" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#d68c3e" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="nilavilakku-brass" x1="6" y1="11" x2="26" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#cfa056" />
              <stop offset="48%" stopColor="#8d6530" />
              <stop offset="100%" stopColor="#4c3518" />
            </linearGradient>
          </defs>

          {/* Subtle warm flame aura */}
          <circle cx="5.5" cy="7" r="7.5" fill="url(#nilavilakku-halo)" className="lamp-flame-halo" />

          {/* Living flame anchored with exact tip at (4, 3) */}
          <g className="lamp-flame-group">
            <g className="lamp-flame-shimmer">
              <path
                d="M4 3 C5.7 5.2 7.5 7.4 7.2 9.6 C7 11 5.7 11.7 4.7 11.3 C3.7 10.9 3.3 9.7 3.6 8.2 C3.8 6.8 3.9 5.0 4 3 Z"
                fill="#e3943c"
              />
              <path
                d="M4.2 5.0 C5.2 6.6 6.2 8.1 6.0 9.4 C5.8 10.2 5.1 10.6 4.6 10.4 C4.1 10.1 3.9 9.3 4.0 8.3 C4.1 7.2 4.1 6.0 4.2 5.0 Z"
                fill="#ffe4a3"
              />
            </g>
          </g>

          {/* Hand-diya / Kerala bronze oil-lamp spout, oil bowl & sculpted handle */}
          <g className="lamp-body-group">
            {/* Spout lip cradling wick & oil pool */}
            <path
              d="M4.8 10.9 C6.3 10.4 8.5 11.3 10.6 12.1 L17.8 14.8 C20.4 15.8 21.8 18.2 20.6 20.6 C19.4 22.9 16.2 23.7 13.0 22.2 C9.6 20.6 7.0 17.5 6.3 14.3 C5.9 12.7 5.2 11.8 4.8 10.9 Z"
              fill="url(#nilavilakku-brass)"
              stroke="#24190c"
              strokeWidth="0.65"
            />
            {/* Inner dark oil reservoir */}
            <ellipse
              cx="14.1"
              cy="17.2"
              rx="4.1"
              ry="2.0"
              transform="rotate(24 14.1 17.2)"
              fill="#1b140d"
              fillOpacity="0.88"
            />
            {/* Rim specular edge */}
            <path
              d="M6.8 11.8 C10.4 12.7 14.8 14.3 18.5 16.1"
              stroke="#e5bd78"
              strokeOpacity="0.65"
              strokeWidth="0.7"
              strokeLinecap="round"
            />
            {/* Sculpted brass hand-grip stem & finial */}
            <path
              d="M19.8 19.6 C22.4 21.0 25.0 23.4 27.6 26.8 C28.5 27.9 27.9 29.4 26.5 29.0 C24.0 28.2 21.2 25.0 18.6 21.7 Z"
              fill="url(#nilavilakku-brass)"
              stroke="#24190c"
              strokeWidth="0.65"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    </>
  );
}
