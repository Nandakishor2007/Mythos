import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SPATIAL_SCENES } from '../data/myths';
import MoodImage from './MoodImage';
import DistantLightningLayer from './DistantLightningLayer';
import { HeadlineCobweb, ButtonCobweb } from './OrganicCobweb';
import { getSceneCobwebConfig } from '../utils/gothicAtmosphere';

function isPortraitSrc(src) {
  return Boolean(src && (src.includes('neeli-portrait') || src.includes('kathanar-portrait')));
}

export default function SpatialJourney({
  activeIndex,
  onChangeActiveIndex,
  isOverlayOpen,
  onBeginJourney,
  onOpenStory,
  onLightningFlash,
  scrollVelocityRef,
  cursorPlaneRef,
}) {
  const [continuousIndex, setContinuousIndex] = useState(activeIndex);
  const [mouseParallax, setMouseParallax] = useState({ x: 0, y: 0 });
  const [hoveredDot, setHoveredDot] = useState(null); // { idx, top }

  const activeIdxRef = useRef(activeIndex);
  const animStateRef = useRef({ index: activeIndex });
  const activeTweenRef = useRef(null);
  const gestureLockUntilRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const programmaticScrollRef = useRef(false);
  const ignoreScrollUntilRef = useRef(0);
  const settleTimerRef = useRef(null);
  const touchStartYRef = useRef(null);
  const overlayRef = useRef(isOverlayOpen);

  const targetMouseRef = useRef({ x: 0, y: 0 });
  const smoothMouseRef = useRef({ x: 0, y: 0 });
  const lastMouseRenderedRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    overlayRef.current = isOverlayOpen;
    if (isOverlayOpen) {
      setHoveredDot(null);
    }
  }, [isOverlayOpen]);

    const syncWindowScroll = useCallback((idxFloat) => {
    const totalSteps = Math.max(1, SPATIAL_SCENES.length - 1);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    programmaticScrollRef.current = true;
    ignoreScrollUntilRef.current = performance.now() + 450;
    window.scrollTo(0, (idxFloat / totalSteps) * maxScroll);
    requestAnimationFrame(() => {
      programmaticScrollRef.current = false;
    });
  }, []);

  const transitionToScene = useCallback(
    (nextRawIdx) => {
      const clamped = Math.max(0, Math.min(SPATIAL_SCENES.length - 1, nextRawIdx));
      if (clamped === activeIdxRef.current && Math.abs(animStateRef.current.index - clamped) < 0.001) {
        return;
      }

      const prefersReduced =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (activeTweenRef.current) {
        activeTweenRef.current.kill();
      }

      activeIdxRef.current = clamped;
      onChangeActiveIndex(clamped);

      if (prefersReduced) {
        animStateRef.current.index = clamped;
        setContinuousIndex(clamped);
        syncWindowScroll(clamped);
        return;
      }

      const startIdx = animStateRef.current.index;
      const dist = Math.abs(clamped - startIdx);
      const duration = dist > 1 ? 0.92 : 0.86;

      gestureLockUntilRef.current = performance.now() + duration * 1000 + 80;

      activeTweenRef.current = gsap.to(animStateRef.current, {
        index: clamped,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          const cur = animStateRef.current.index;
          setContinuousIndex(cur);
          syncWindowScroll(cur);
          if (scrollVelocityRef) {
            scrollVelocityRef.current = Math.min(28, dist * 16);
          }
        },
        onComplete: () => {
          animStateRef.current.index = clamped;
          setContinuousIndex(clamped);
          ignoreScrollUntilRef.current = performance.now() + 450;
          syncWindowScroll(clamped);
          if (scrollVelocityRef) {
            scrollVelocityRef.current = 0;
          }
          activeTweenRef.current = null;
        },
      });
    },
    [onChangeActiveIndex, scrollVelocityRef, syncWindowScroll]
  );

  // Sync external activeIndex updates (e.g. from TopBar MYTHOS INDIA wordmark)
  useEffect(() => {
    if (activeIndex !== activeIdxRef.current) {
      transitionToScene(activeIndex);
    }
  }, [activeIndex, transitionToScene]);

  // Discrete wheel, trackpad inertia guard, keyboard, touch & scrollbar settle-snap
  useEffect(() => {
    const onWheel = (e) => {
      if (overlayRef.current) return;
      e.preventDefault();

      const now = performance.now();
      if (now < gestureLockUntilRef.current) {
        // Ignore residual trackpad inertia tail during & immediately after transition
        return;
      }

      wheelAccumRef.current += e.deltaY;
      if (Math.abs(wheelAccumRef.current) >= 18) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        transitionToScene(activeIdxRef.current + dir);
      }
    };

    const onKeyDown = (e) => {
      if (overlayRef.current) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        if (performance.now() >= gestureLockUntilRef.current - 120) {
          transitionToScene(activeIdxRef.current + 1);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        if (performance.now() >= gestureLockUntilRef.current - 120) {
          transitionToScene(activeIdxRef.current - 1);
        }
      }
    };

    const onTouchStart = (e) => {
      if (overlayRef.current || !e.touches[0]) return;
      touchStartYRef.current = e.touches[0].clientY;
    };

    const onTouchEnd = (e) => {
      if (overlayRef.current || touchStartYRef.current === null || !e.changedTouches[0]) return;
      const dy = touchStartYRef.current - e.changedTouches[0].clientY;
      touchStartYRef.current = null;
      if (Math.abs(dy) >= 34 && performance.now() >= gestureLockUntilRef.current - 100) {
        transitionToScene(activeIdxRef.current + (dy > 0 ? 1 : -1));
      }
    };

    // Fallback magnetic settle snap if the native scrollbar is dragged manually
    const onNativeScroll = () => {
      if (
        activeTweenRef.current ||
        overlayRef.current ||
        programmaticScrollRef.current ||
        performance.now() < ignoreScrollUntilRef.current
      ) {
        return;
      }
      const totalSteps = Math.max(1, SPATIAL_SCENES.length - 1);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const rawIdx = (window.scrollY / maxScroll) * totalSteps;
      animStateRef.current.index = rawIdx;
      setContinuousIndex(rawIdx);

      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      settleTimerRef.current = setTimeout(() => {
        transitionToScene(Math.round(rawIdx));
      }, 120);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('scroll', onNativeScroll, { passive: true });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('scroll', onNativeScroll);
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, [transitionToScene]);

  // Multi-plane damped cursor parallax (idle when cursor stops)
  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const onMouseMove = (e) => {
      targetMouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    let rafId = null;
    const tick = () => {
      if (!overlayRef.current) {
        smoothMouseRef.current.x +=
          (targetMouseRef.current.x - smoothMouseRef.current.x) * 0.08;
        smoothMouseRef.current.y +=
          (targetMouseRef.current.y - smoothMouseRef.current.y) * 0.08;

        if (cursorPlaneRef) {
          cursorPlaneRef.current.x = smoothMouseRef.current.x;
          cursorPlaneRef.current.y = smoothMouseRef.current.y;
        }

        if (
          Math.abs(smoothMouseRef.current.x - lastMouseRenderedRef.current.x) > 0.002 ||
          Math.abs(smoothMouseRef.current.y - lastMouseRenderedRef.current.y) > 0.002
        ) {
          lastMouseRenderedRef.current = {
            x: smoothMouseRef.current.x,
            y: smoothMouseRef.current.y,
          };
          setMouseParallax({
            x: smoothMouseRef.current.x,
            y: smoothMouseRef.current.y,
          });
        }
      }

      if (scrollVelocityRef && !activeTweenRef.current) {
        scrollVelocityRef.current *= 0.88;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [cursorPlaneRef, scrollVelocityRef]);

  const roundedCurrent = Math.max(
    0,
    Math.min(SPATIAL_SCENES.length - 1, Math.round(continuousIndex))
  );
  const { x: mx, y: my } = mouseParallax;

  const previewScene = hoveredDot ? SPATIAL_SCENES[hoveredDot.idx] : null;

  return (
    <>
      {/* Scrollbar Track (keeps native scroll ratio aligned cleanly) */}
      <div
        className="scroll-track"
        style={{ height: `${SPATIAL_SCENES.length * 100}vh` }}
        aria-hidden="true"
      />

      {/* Single Fixed Spatial Viewport */}
      <main className="fixed-spatial-viewport" aria-label="Spatial Folklore Journey">
        <DistantLightningLayer
          scene={SPATIAL_SCENES[roundedCurrent]}
          isStoryOpen={isOverlayOpen}
          onLightningFlash={onLightningFlash}
        />
        {SPATIAL_SCENES.map((scene, idx) => {
          if (Math.abs(idx - roundedCurrent) > 1) return null;

          const delta = idx - continuousIndex;
          const absDelta = Math.abs(delta);
          const isCurrent = idx === roundedCurrent && absDelta < 0.35;

          const scale =
            delta >= 0 ? 1 - delta * 0.16 : 1 + Math.abs(delta) * 0.2;
          const opacity = Math.max(0, 1 - Math.pow(absDelta / 0.88, 1.65));
          const blurPx = absDelta < 0.01 ? 0 : Math.min(8, Math.pow(absDelta, 1.35) * 8.5);

          const platePx = mx * -14;
          const platePy = my * -10;
          const copyPx = mx * -24;
          const copyPy = my * -16;

          const layoutClass = idx % 2 === 1 ? 'layout-left' : 'layout-right';
          const focalImg = scene.portraitImage || scene.heroImage;
          const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 860 : true;
          const webCfg = getSceneCobwebConfig(scene.id, idx);

          return (
            <section
              key={scene.id}
              className="spatial-scene-layer"
              aria-hidden={!isCurrent}
              style={{
                opacity,
                transform: `scale(${scale.toFixed(4)})`,
                filter: blurPx > 0.12 ? `blur(${blurPx.toFixed(2)}px)` : 'none',
                pointerEvents: isCurrent ? 'auto' : 'none',
                willChange: 'transform, opacity',
                zIndex: isCurrent ? 3 : 2,
              }}
            >
              <MoodImage
                src={scene.heroImage}
                alt=""
                className="scene-ambient-backdrop"
              />

              {scene.isPrologue ? (
                <div
                  className="prologue-centerpiece"
                  style={{
                    transform: `translate3d(${copyPx.toFixed(1)}px, ${copyPy.toFixed(1)}px, 0)`,
                  }}
                >
                  <div className="region-kicker">{scene.region}</div>
                  <h1 className="stage-headline has-gothic-accent">
                    {scene.title}
                    {webCfg.showHeadlineWeb && (
                      <HeadlineCobweb
                        seed={webCfg.seed + 13}
                        corner={webCfg.headlineCorner}
                      />
                    )}
                  </h1>
                  <p className="stage-sentence">{scene.hook}</p>
                  <button
                    type="button"
                    onClick={onBeginJourney}
                    className="read-trigger has-cobweb-trigger"
                  >
                    <span>Enter the mist →</span>
                    {webCfg.showButtonWeb && <ButtonCobweb seed={webCfg.seed + 37} />}
                  </button>
                  <div
                    style={{
                      marginTop: '3.5rem',
                      fontSize: '0.72rem',
                      letterSpacing: '0.26em',
                      textTransform: 'uppercase',
                      color: 'var(--text-ash)',
                      opacity: 0.72,
                    }}
                  >
                    Scroll gently
                  </div>
                </div>
              ) : (
                <div className={`asymmetric-frame ${layoutClass}`}>
                  <div
                    className={`asymmetric-plate ${isCurrent ? 'is-active' : ''}`}
                    onClick={() => isCurrent && onOpenStory(scene.id)}
                    style={{
                      cursor: isCurrent ? 'pointer' : 'default',
                      transform: isDesktop
                        ? `translate3d(${
                            (layoutClass === 'layout-left'
                              ? -window.innerWidth * 0.13
                              : window.innerWidth * 0.13) + platePx
                          }px, ${platePy.toFixed(1)}px, 0)`
                        : `translate3d(${(platePx * 0.4).toFixed(1)}px, ${(platePy * 0.4).toFixed(1)}px, 0)`,
                    }}
                  >
                    <MoodImage
                      src={focalImg}
                      alt={scene.title}
                      style={{
                        objectPosition: isPortraitSrc(focalImg) ? 'center 18%' : 'center 25%',
                      }}
                    />
                  </div>

                  <div
                    className="asymmetric-copy"
                    style={{
                      transform: `translate3d(${copyPx.toFixed(1)}px, ${copyPy.toFixed(1)}px, 0)`,
                    }}
                  >
                    <div className="region-kicker">{scene.state || scene.region}</div>
                    <h2 className="stage-headline has-gothic-accent">
                      {scene.title}
                      {webCfg.showHeadlineWeb && (
                        <HeadlineCobweb
                          seed={webCfg.seed + 19}
                          corner={webCfg.headlineCorner}
                        />
                      )}
                    </h2>
                    <p className="stage-sentence">{scene.hook}</p>
                    <button
                      type="button"
                      onClick={() => onOpenStory(scene.id)}
                      className="read-trigger has-cobweb-trigger"
                    >
                      <span>Read the legend →</span>
                      {webCfg.showButtonWeb && <ButtonCobweb seed={webCfg.seed + 41} />}
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </main>

      {/* Minimal Vertical Progress Rail + Clamped Mini Image Hover Preview */}
      <nav
        className="vertical-rail"
        aria-label="Myth Progression"
        onMouseLeave={() => setHoveredDot(null)}
      >
        {SPATIAL_SCENES.map((scene, idx) => (
          <button
            key={scene.id}
            type="button"
            onMouseEnter={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
              const clampedTop = Math.max(20, Math.min(vh - 96, rect.top + rect.height / 2 - 38));
              setHoveredDot({ idx, top: clampedTop });
            }}
            onFocus={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
              const clampedTop = Math.max(20, Math.min(vh - 96, rect.top + rect.height / 2 - 38));
              setHoveredDot({ idx, top: clampedTop });
            }}
            onClick={() => {
              transitionToScene(idx);
            }}
            className={`rail-dot-btn ${idx === roundedCurrent ? 'active' : ''}`}
            aria-label={`Jump to ${scene.title}`}
          >
            <span className="rail-dot" />
          </button>
        ))}
      </nav>

      {/* Floating Smoked-Glass Mini Preview Card */}
      <div
        className={`rail-preview-popup ${previewScene ? 'is-visible' : ''}`}
        style={{
          top: hoveredDot ? `${hoveredDot.top}px` : '50%',
        }}
        aria-hidden="true"
      >
        {previewScene && (
          <>
            <div className="rail-preview-thumb">
              <MoodImage
                src={previewScene.portraitImage || previewScene.heroImage}
                alt={previewScene.title}
              />
            </div>
            <div className="rail-preview-meta">
              <span className="rail-preview-region">
                {previewScene.state || previewScene.region}
              </span>
              <span className="rail-preview-title">{previewScene.title}</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}
