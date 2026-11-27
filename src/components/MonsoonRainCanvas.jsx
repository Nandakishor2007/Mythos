import React, { useEffect, useRef } from 'react';

/**
 * Monsoon Nocturne Rain Engine
 * Renders 3 depth layers of diagonal rain streaks with gentle cursor/scroll velocity coupling.
 * Elevates cleanly inside the Story Reader with attenuated opacity over the centered reading column.
 */
export default function MonsoonRainCanvas({
  storyOpen = false,
  archiveOpen = false,
  storyMistTheme = false,
  scrollVelocityRef = null,
  cursorPlaneRef = null,
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ storyOpen, storyMistTheme });

  useEffect(() => {
    stateRef.current = { storyOpen, storyMistTheme };
  }, [storyOpen, storyMistTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let mouseOffset = 0;
    let targetMouseOffset = 0;
    let lastScrollY = window.scrollY;
    let localScrollBoost = 0;

    const LAYERS = [
      { count: 105, speedY: 4.4, len: 12, alpha: 0.08, lineWidth: 0.7 },
      { count: 80, speedY: 8.6, len: 20, alpha: 0.14, lineWidth: 0.95 },
      { count: 44, speedY: 14.2, len: 30, alpha: 0.22, lineWidth: 1.2 },
    ];

    const drops = [];
    const seedDrops = () => {
      drops.length = 0;
      LAYERS.forEach((layer, layerIdx) => {
        for (let i = 0; i < layer.count; i += 1) {
          drops.push({
            layer: layerIdx,
            x: Math.random() * (width + 260) - 130,
            y: Math.random() * height,
            speedY: layer.speedY * (0.85 + Math.random() * 0.3),
            len: layer.len * (0.85 + Math.random() * 0.35),
            alpha: layer.alpha * (0.75 + Math.random() * 0.45),
            lineWidth: layer.lineWidth,
          });
        }
      });
    };
    seedDrops();

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      seedDrops();
    };

    const onMouseMove = (e) => {
      targetMouseOffset = (e.clientX / width - 0.5) * 1.6;
    };

    const onScroll = () => {
      const dy = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;
      localScrollBoost = Math.min(9, localScrollBoost + dy * 0.045);
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = null;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      mouseOffset += (targetMouseOffset - mouseOffset) * 0.04;
      localScrollBoost *= 0.91;

      const externalBoost = scrollVelocityRef
        ? Math.min(10, Math.abs(scrollVelocityRef.current) * 0.18)
        : 0;
      const velocityBoost = Math.max(localScrollBoost, externalBoost);

      const parallaxX = cursorPlaneRef ? cursorPlaneRef.current.x * 6 : 0;
      const parallaxY = cursorPlaneRef ? cursorPlaneRef.current.y * 4 : 0;
      const { storyOpen: inStory, storyMistTheme: inMistPaper } = stateRef.current;

      const baseWindRatio = -0.14 + mouseOffset * 0.08;
      for (let i = 0; i < drops.length; i += 1) {
        const d = drops[i];
        const vy = d.speedY + velocityBoost * (0.3 + d.layer * 0.35);
        const vx = vy * baseWindRatio;

        d.x += vx;
        d.y += vy;

        if (d.y > height + 35) {
          d.y = -35;
          d.x = Math.random() * (width + 260) - 130;
        }
        if (d.x < -140) d.x = width + 100;
        if (d.x > width + 140) d.x = -100;

        if (inStory && inMistPaper) {
          ctx.strokeStyle = `rgba(42, 62, 58, ${(d.alpha * 0.65).toFixed(3)})`;
        } else {
          ctx.strokeStyle =
            d.layer === 2
              ? `rgba(214, 228, 224, ${d.alpha})`
              : `rgba(155, 186, 180, ${d.alpha})`;
        }

        ctx.lineWidth = d.lineWidth;
        ctx.beginPath();
        ctx.moveTo(d.x + parallaxX * 0.5, d.y + parallaxY * 0.5);
        ctx.lineTo(
          d.x + parallaxX * 0.5 + baseWindRatio * d.len,
          d.y + parallaxY * 0.5 + d.len
        );
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, [scrollVelocityRef, cursorPlaneRef]);

  const zIndex = storyOpen ? 92 : 3;
  const opacity = storyOpen ? (storyMistTheme ? 0.35 : 0.72) : archiveOpen ? 0.36 : 1;
  const filter = !storyOpen && archiveOpen ? 'blur(4px)' : 'none';

  // Attenuate rain softly over the centered 680px story column while keeping outer margins crisp
  const maskStyle = storyOpen
    ? {
        WebkitMaskImage:
          'linear-gradient(90deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.34) 28%, rgba(0,0,0,0.34) 72%, rgba(0,0,0,0.95) 100%)',
        maskImage:
          'linear-gradient(90deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.34) 28%, rgba(0,0,0,0.34) 72%, rgba(0,0,0,0.95) 100%)',
      }
    : {};

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="monsoon-rain-canvas"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex,
        pointerEvents: 'none',
        opacity,
        filter,
        transition: 'opacity 0.55s ease, filter 0.55s ease',
        ...maskStyle,
      }}
    />
  );
}
