import React, { useEffect, useMemo, useRef } from 'react';
import { getSceneSmokeConfig } from '../utils/gothicAtmosphere';

function hash2(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, seed, octaves = 5) {
  let val = 0;
  let amp = 0.52;
  let freq = 1;
  for (let o = 0; o < octaves; o += 1) {
    val += amp * valueNoise2D(x * freq, y * freq, seed + o * 37);
    freq *= 2.04;
    amp *= 0.5;
  }
  return val;
}

function bakeBillowingCloudSprite(width, height, seed, rgb) {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  const img = octx.createImageData(width, height);
  const data = img.data;

  const hx = width * 0.5;
  const hy = height * 0.5;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const nx = (x - hx) / hx;
      const ny = (y - hy) / hy;

      const edgeJitter = (fbm(nx * 2.4 + 1.9, ny * 2.4 + 4.3, seed + 11, 3) - 0.5) * 0.4;
      const dist = Math.sqrt(nx * nx * 0.92 + ny * ny * 1.15) + edgeJitter;
      if (dist >= 1) continue;

      const falloff = Math.pow(Math.max(0, 1 - dist), 1.9);

      const warpX = fbm(nx * 2.5 + 3.1, ny * 2.7 + 1.4, seed, 4);
      const warpY = fbm(nx * 2.5 + 7.9, ny * 2.7 + 5.6, seed + 29, 4);
      const baseTurbulence = fbm(
        nx * 3.1 + (warpX - 0.5) * 2.1,
        ny * 3.4 + (warpY - 0.5) * 2.1,
        seed + 97,
        5
      );
      const detail =
        1 - Math.abs(fbm(nx * 5.0 + warpY * 1.3, ny * 5.0 + warpX * 1.3, seed + 211, 3) * 2 - 1);
      const density = Math.max(0, (baseTurbulence * 0.72 + detail * 0.3 - 0.24) * 1.45);

      const alpha = Math.min(255, Math.floor(falloff * density * 225));
      const idx = (y * width + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = alpha;
    }
  }

  octx.putImageData(img, 0, 0);
  return off;
}

/**
 * 60fps Subtle Bottom-Concentrated Flowing Smoke Engine
 * Uses deeper cool-slate tones (#273D39 and #556E68) at restrained opacity (~0.14–0.22 peak),
 * fading cleanly before mid-screen so headlines and "SCROLL GENTLY" remain sharp.
 */
export default function AtmosphericSmokeCanvas({
  sceneId = 'prologue',
  sceneIndex = 0,
  isStoryOpen = false,
  isArchiveOpen = false,
  storyMistTheme = false,
  scrollVelocityRef = null,
  cursorPlaneRef = null,
}) {
  const canvasRef = useRef(null);

  const targetConfig = useMemo(
    () => getSceneSmokeConfig(sceneId, sceneIndex),
    [sceneId, sceneIndex]
  );
  const targetConfigRef = useRef(targetConfig);
  const overlayStateRef = useRef({ isStoryOpen, isArchiveOpen, storyMistTheme });

  useEffect(() => {
    targetConfigRef.current = targetConfig;
  }, [targetConfig]);

  useEffect(() => {
    overlayStateRef.current = { isStoryOpen, isArchiveOpen, storyMistTheme };
  }, [isStoryOpen, isArchiveOpen, storyMistTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Deeper Monsoon Nocturne smoke tones: #273D39 and #556E68
    const deepSprites = [
      bakeBillowingCloudSprite(240, 150, 103, [39, 61, 57]),
      bakeBillowingCloudSprite(240, 150, 211, [48, 72, 67]),
    ];
    const midSprites = [
      bakeBillowingCloudSprite(240, 150, 317, [85, 110, 104]),
      bakeBillowingCloudSprite(240, 150, 421, [74, 98, 92]),
    ];
    const wispSprites = [
      bakeBillowingCloudSprite(220, 140, 523, [96, 122, 115]),
    ];

    const plumes = [];

    // Layer 0: Slow deep bottom bank hugging y: 86%-101%
    for (let i = 0; i < 8; i += 1) {
      plumes.push({
        layer: 0,
        sprite: deepSprites[i % deepSprites.length],
        blend: 'source-over',
        xNorm: (i / 8) * 1.45 - 0.22,
        yNorm: 0.87 + Math.random() * 0.14,
        vxFactor: 0.5 + Math.random() * 0.24,
        curlAmp: 6 + Math.random() * 7,
        curlFreq: 0.00045 + Math.random() * 0.00025,
        pulseFreq: 0.0006 + Math.random() * 0.0004,
        phase: Math.random() * Math.PI * 2,
        wScale: 0.36 + Math.random() * 0.12,
        hScale: 0.21 + Math.random() * 0.07,
        rot: (Math.random() - 0.5) * 0.2,
        rotSpeed: (Math.random() - 0.5) * 0.0003,
        baseAlpha: 0.17 + Math.random() * 0.05,
      });
    }

    // Layer 1: Medium swirling currents in bottom 25%-32% (y: 74%-94%)
    for (let i = 0; i < 11; i += 1) {
      plumes.push({
        layer: 1,
        sprite: midSprites[i % midSprites.length],
        blend: 'screen',
        xNorm: (i / 11) * 1.5 - 0.25,
        yNorm: 0.76 + Math.random() * 0.18,
        vxFactor: 0.96 + Math.random() * 0.35,
        curlAmp: 9 + Math.random() * 11,
        curlFreq: 0.0006 + Math.random() * 0.00035,
        pulseFreq: 0.0008 + Math.random() * 0.0005,
        phase: Math.random() * Math.PI * 2,
        wScale: 0.29 + Math.random() * 0.11,
        hScale: 0.17 + Math.random() * 0.07,
        rot: (Math.random() - 0.5) * 0.38,
        rotSpeed: (Math.random() - 0.5) * 0.00055,
        baseAlpha: 0.13 + Math.random() * 0.06,
      });
    }

    // Layer 2: Faster subtle wispy curling tendrils in bottom 28% (y: 72%-90%)
    for (let i = 0; i < 8; i += 1) {
      plumes.push({
        layer: 2,
        sprite: wispSprites[0],
        blend: 'screen',
        xNorm: (i / 8) * 1.55 - 0.28,
        yNorm: 0.72 + Math.random() * 0.19,
        vxFactor: 1.55 + Math.random() * 0.45,
        curlAmp: 10 + Math.random() * 10,
        curlFreq: 0.00075 + Math.random() * 0.0004,
        pulseFreq: 0.001 + Math.random() * 0.0006,
        phase: Math.random() * Math.PI * 2,
        wScale: 0.24 + Math.random() * 0.09,
        hScale: 0.14 + Math.random() * 0.05,
        rot: (Math.random() - 0.5) * 0.45,
        rotSpeed: (Math.random() - 0.5) * 0.00075,
        baseAlpha: 0.1 + Math.random() * 0.05,
      });
    }

    const smoothCfg = {
      intensity: targetConfigRef.current.intensity,
      speed: targetConfigRef.current.speed,
      direction: targetConfigRef.current.direction,
      floorOpacity: targetConfigRef.current.floorOpacity,
      plumeScale: targetConfigRef.current.plumeScale,
    };

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let rafId = null;
    let lastTime = performance.now();

    const render = (now) => {
      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      const dtScale = dt / 16.667;

      const { isStoryOpen: storyOpen, isArchiveOpen: archiveOpen, storyMistTheme: lightMist } =
        overlayStateRef.current;

      ctx.clearRect(0, 0, width, height);

      if (storyOpen && lightMist) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const tgt = targetConfigRef.current;
      smoothCfg.intensity += (tgt.intensity - smoothCfg.intensity) * 0.04;
      smoothCfg.speed += (tgt.speed - smoothCfg.speed) * 0.04;
      smoothCfg.direction += (tgt.direction - smoothCfg.direction) * 0.04;
      smoothCfg.floorOpacity += (tgt.floorOpacity - smoothCfg.floorOpacity) * 0.04;
      smoothCfg.plumeScale += (tgt.plumeScale - smoothCfg.plumeScale) * 0.04;

      const overlayAttenuation = storyOpen ? 0.68 : archiveOpen ? 0.52 : 1;
      const scrollSurge = scrollVelocityRef
        ? Math.min(1.6, Math.abs(scrollVelocityRef.current) * 0.045)
        : 0;
      const cursorX = cursorPlaneRef ? cursorPlaneRef.current.x : 0;
      const cursorY = cursorPlaneRef ? cursorPlaneRef.current.y : 0;

      // Subtle dark-slate bottom floor gradient (confined strictly to bottom 22%-26%)
      const bankTop = height * (storyOpen ? 0.77 : 0.74);
      const floorGrad = ctx.createLinearGradient(0, height, 0, bankTop);
      const bankAlpha = Math.min(0.2, 0.17 * smoothCfg.floorOpacity * overlayAttenuation);
      floorGrad.addColorStop(0, `rgba(39, 61, 57, ${bankAlpha})`);
      floorGrad.addColorStop(0.55, `rgba(39, 61, 57, ${bankAlpha * 0.36})`);
      floorGrad.addColorStop(1, 'rgba(39, 61, 57, 0)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, bankTop, width, height - bankTop);

      for (let i = 0; i < plumes.length; i += 1) {
        const p = plumes[i];
        const dirSign = smoothCfg.direction >= 0 ? 1 : -1;
        const speedPx = 0.00066 * smoothCfg.speed * p.vxFactor * dirSign;
        const surgePx = scrollSurge * 0.00022 * (p.layer + 1) * dirSign;

        p.xNorm += (speedPx + surgePx) * dtScale;
        p.rot += p.rotSpeed * dtScale;

        if (p.xNorm > 1.36) p.xNorm = -0.36;
        if (p.xNorm < -0.36) p.xNorm = 1.36;

        const curlY = Math.sin(now * p.curlFreq + p.phase) * p.curlAmp;
        const pulse = 0.85 + 0.15 * Math.sin(now * p.pulseFreq + p.phase * 1.3);
        const depthParallax = (p.layer + 1) * 8;

        // Inside Story Reader keep smoke tucked lower along bottom 20%-25%
        const effectiveY = storyOpen ? 0.8 + (p.yNorm - 0.72) * 0.72 : p.yNorm;

        const px = p.xNorm * width - cursorX * depthParallax;
        const py = effectiveY * height + curlY - cursorY * (depthParallax * 0.35);

        const alpha = Math.min(
          0.22,
          p.baseAlpha * smoothCfg.intensity * pulse * overlayAttenuation
        );
        if (alpha <= 0.004) continue;

        const pw = Math.max(width, 960) * p.wScale * smoothCfg.plumeScale;
        const ph = Math.max(height, 640) * p.hScale * smoothCfg.plumeScale;

        ctx.save();
        ctx.globalCompositeOperation = p.blend;
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.drawImage(p.sprite, -pw * 0.5, -ph * 0.5, pw, ph);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [cursorPlaneRef, scrollVelocityRef]);

  // Inside Story Reader elevate above reader backdrop (90) cleanly; on stage stay at 5
  const zIndex = isStoryOpen ? 91 : isArchiveOpen ? 81 : 5;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="gothic-smoke-canvas"
      style={{ zIndex }}
    />
  );
}
