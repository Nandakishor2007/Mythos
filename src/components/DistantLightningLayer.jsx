import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getMythSilhouetteType } from '../utils/gothicAtmosphere';

function MythSilhouetteSvg({ type }) {
  if (type === 'banyan') {
    return (
      <svg
        viewBox="0 0 1200 540"
        preserveAspectRatio="xMidYMax slice"
        className="lightning-silhouette-svg"
        aria-hidden="true"
      >
        <path
          d="M0 540 L0 485 Q180 465 360 478 Q560 492 780 472 Q990 458 1200 482 L1200 540 Z"
          fill="#06090a"
        />
        {/* Sprawling ancient banyan crown, twisted trunk & hanging aerial roots */}
        <path
          d="M525 492 C518 420 508 350 472 305 C425 248 310 250 250 220 C210 200 208 158 248 134 C295 106 385 112 435 90 C495 62 595 52 668 82 C725 105 795 96 845 128 C890 156 882 204 830 222 C765 244 690 245 648 296 C615 336 602 415 612 492 Z"
          fill="#06090a"
        />
        {/* Aerial roots descending to earth */}
        <path
          d="M310 232 Q306 355 312 480 M348 242 Q352 362 344 482 M408 256 Q402 365 408 485 M706 248 Q712 365 704 484 M778 232 Q772 350 780 482 M824 218 Q830 342 822 482"
          stroke="#06090a"
          strokeWidth="4.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M282 225 Q280 330 286 440 M438 270 Q442 370 436 476 M670 272 Q664 365 668 475 M744 242 Q748 355 742 478"
          stroke="#06090a"
          strokeWidth="2.1"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }

  if (type === 'fort-rampart') {
    return (
      <svg
        viewBox="0 0 1200 540"
        preserveAspectRatio="xMidYMax slice"
        className="lightning-silhouette-svg"
        aria-hidden="true"
      >
        {/* Jagged ridge + ruined desert fort ramparts & broken watchtower */}
        <path
          d="M0 540 L0 448 L120 426 L230 438 L245 335 L270 335 L270 355 L292 355 L292 335 L322 335 L322 355 L345 355 L345 322 L392 322 L392 365 L455 365 L475 270 L505 256 L505 228 L528 228 L528 252 L556 252 L556 228 L582 228 L582 260 L608 272 L622 368 L715 368 L735 338 L770 338 L770 358 L802 358 L802 330 L850 330 L850 375 L965 398 L1085 432 L1200 446 L1200 540 Z"
          fill="#06090a"
        />
        {/* Ruined arch opening catching faint sky backlight */}
        <path
          d="M526 378 L526 328 Q544 302 562 328 L562 378 Z"
          fill="#4a635e"
          fillOpacity="0.28"
        />
      </svg>
    );
  }

  if (type === 'swaying-palms') {
    return (
      <svg
        viewBox="0 0 1200 540"
        preserveAspectRatio="xMidYMax slice"
        className="lightning-silhouette-svg"
        aria-hidden="true"
      >
        <path
          d="M0 540 L0 475 Q300 452 620 476 Q920 494 1200 468 L1200 540 Z"
          fill="#06090a"
        />
        {/* Leaning left palmyra */}
        <path d="M235 480 Q210 315 174 162 L188 164 Q224 316 252 480 Z" fill="#06090a" />
        <path
          d="M180 165 C130 135 88 148 56 178 C98 165 138 162 175 174 C128 188 94 218 76 254 C112 222 146 196 180 182 C164 215 154 248 158 282 C172 246 182 212 188 182 C214 206 238 232 254 264 C242 224 220 194 192 174 C228 162 266 168 302 188 C272 150 226 138 186 162 C202 126 226 98 258 84 C216 92 186 120 180 165 Z"
          fill="#06090a"
        />
        {/* Tall right leaning coconut palm */}
        <path d="M925 488 Q960 302 1018 134 L1033 138 Q978 306 944 488 Z" fill="#06090a" />
        <path
          d="M1024 136 C968 102 918 112 878 145 C928 128 972 128 1018 144 C968 164 934 198 916 236 C954 202 990 174 1022 154 C1012 192 1008 232 1016 268 C1026 228 1032 190 1034 152 C1062 178 1090 212 1106 248 C1094 204 1070 168 1036 144 C1078 130 1122 138 1160 162 C1126 120 1078 106 1032 132 C1050 94 1078 68 1110 54 C1066 62 1036 92 1024 136 Z"
          fill="#06090a"
        />
      </svg>
    );
  }

  if (type === 'eyes') {
    return (
      <svg
        viewBox="0 0 1200 540"
        preserveAspectRatio="xMidYMid slice"
        className="lightning-silhouette-svg"
        aria-hidden="true"
      >
        {/* Shadowy treeline & distant looming silhouette with glowing slit eyes */}
        <path
          d="M0 540 L0 462 Q190 432 390 462 Q610 490 835 454 Q1025 426 1200 458 L1200 540 Z"
          fill="#050809"
        />
        <path
          d="M545 480 C540 375 552 292 598 258 C646 292 658 375 654 480 Z"
          fill="#050809"
        />
        {/* Faint eerie pair of distant eyes glinting softly in dark mist */}
        <g transform="translate(598, 294)">
          <path
            d="M-24 0 Q-14 -5 -4 1 Q-14 5 -24 0 Z"
            fill="#b7cec7"
            fillOpacity="0.88"
          />
          <path
            d="M4 1 Q14 -5 24 0 Q14 5 4 1 Z"
            fill="#b7cec7"
            fillOpacity="0.88"
          />
          <circle cx="-14" cy="0" r="1.6" fill="#06090a" />
          <circle cx="14" cy="0" r="1.6" fill="#06090a" />
        </g>
      </svg>
    );
  }

  // Default: misty stepped Kerala temple gopuram & sloping tharavadu roof
  return (
    <svg
      viewBox="0 0 1200 540"
      preserveAspectRatio="xMidYMax slice"
      className="lightning-silhouette-svg"
      aria-hidden="true"
    >
      <path
        d="M0 540 L0 472 Q260 454 510 468 L510 385 L445 385 L525 320 L485 320 L552 258 L524 258 L578 196 L562 196 L600 138 L638 196 L622 196 L676 258 L648 258 L715 320 L675 320 L755 385 L690 385 L690 468 Q945 450 1200 474 L1200 540 Z"
        fill="#06090a"
      />
      {/* Traditional sloping Kerala gable wing */}
      <path
        d="M170 474 L210 412 L185 412 L285 350 L385 412 L360 412 L405 474 Z"
        fill="#06090a"
      />
    </svg>
  );
}

/**
 * Distant Monsoon Lightning & Fleeting Background Myth Silhouettes.
 * Triggers a realistic subtle double-flash every 20–30s (randomized) and hides
 * cleanly inside the Story Reader so reading stays completely undisturbed.
 */
export default function DistantLightningLayer({
  scene,
  isStoryOpen = false,
  onLightningFlash,
}) {
  const [flashLevel, setFlashLevel] = useState(0); // 0..1 envelope
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const onFlashRef = useRef(onLightningFlash);
  const storyOpenRef = useRef(isStoryOpen);

  useEffect(() => {
    onFlashRef.current = onLightningFlash;
  }, [onLightningFlash]);

  useEffect(() => {
    storyOpenRef.current = isStoryOpen;
    if (isStoryOpen) {
      setFlashLevel(0);
    }
  }, [isStoryOpen]);

  const silhouetteType = useMemo(() => getMythSilhouetteType(scene), [scene]);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const scheduleNext = () => {
      // Randomized 20 to 30 seconds interval
      const delay = 20000 + Math.random() * 10000;
      timerRef.current = setTimeout(runFlash, delay);
    };

    const runFlash = () => {
      if (storyOpenRef.current) {
        scheduleNext();
        return;
      }

      if (onFlashRef.current) {
        onFlashRef.current();
      }

      const start = performance.now();
      const totalMs = 420; // ~250ms–450ms double-flicker fade

      const step = (now) => {
        if (storyOpenRef.current) {
          setFlashLevel(0);
          return;
        }
        const t = now - start;
        if (t >= totalMs) {
          setFlashLevel(0);
          scheduleNext();
          return;
        }

        // Realistic double-flash envelope: sharp primary peak, dip, softer after-flicker, smooth decay
        let env = 0;
        if (t < 48) {
          env = t / 48;
        } else if (t < 115) {
          env = 1 - ((t - 48) / 67) * 0.72;
        } else if (t < 175) {
          env = 0.28 + ((t - 115) / 60) * 0.44;
        } else {
          env = 0.72 * Math.pow(1 - (t - 175) / (totalMs - 175), 1.8);
        }

        setFlashLevel(Math.max(0, Math.min(1, env)));
        rafRef.current = requestAnimationFrame(step);
      };

      rafRef.current = requestAnimationFrame(step);
    };

    scheduleNext();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (isStoryOpen || flashLevel <= 0.005) return null;

  // Atmospheric sky pulse ~0.08 to 0.13 peak, silhouette ~0.16 to 0.21 peak
  const skyAlpha = (flashLevel * 0.125).toFixed(4);
  const silAlpha = (flashLevel * 0.21).toFixed(4);

  return (
    <div
      className="distant-lightning-layer"
      aria-hidden="true"
      style={{
        background: `radial-gradient(ellipse 92% 62% at 50% 24%, rgba(162, 196, 188, ${skyAlpha}) 0%, rgba(92, 128, 122, ${(flashLevel * 0.06).toFixed(4)}) 52%, transparent 88%)`,
      }}
    >
      <div
        className="distant-silhouette-wrap"
        style={{ opacity: silAlpha }}
      >
        <MythSilhouetteSvg type={silhouetteType} />
      </div>
    </div>
  );
}
