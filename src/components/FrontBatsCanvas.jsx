import React, { useEffect, useRef } from 'react';

/**
 * Draws an anatomically articulated bat silhouette facing +X (rotated by pitch/heading).
 * flapVal in [-1, 1]: +1 = full upstroke extension, -1 = full power downstroke sweep.
 */
function drawRealisticBat(ctx, size, flapVal, foldRatio, blurPx) {
  const halfSpan = size * (0.95 - foldRatio * 0.14);
  const wristX = halfSpan * 0.38;
  const wristY = -flapVal * size * 0.28 - size * 0.08;
  const tipX = halfSpan;
  const tipY = -flapVal * size * 0.58 + (flapVal < 0 ? 0.08 * size : -0.05 * size);

  // Phalangeal trailing membrane anchor scallops
  const d3x = halfSpan * 0.72;
  const d3y = tipY + size * 0.22;
  const d4x = halfSpan * 0.48;
  const d4y = wristY + size * 0.3;
  const ankleX = halfSpan * 0.16;
  const ankleY = size * 0.24;

  ctx.save();
  if (blurPx > 0.2) {
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = blurPx;
  }

  // Draw left and right wings mirrored across the flight centerline? Wait: in side/3-quarter view
  // we render subtle 3/4 perspective: far wing slightly foreshortened, near wing full span.
  const drawWing = (sideSign, perspScale) => {
    ctx.save();
    ctx.scale(perspScale, sideSign);
    ctx.beginPath();
    // Shoulder -> Wrist (leading edge arm)
    ctx.moveTo(size * 0.06, size * 0.04);
    ctx.quadraticCurveTo(wristX * 0.55, wristY * 0.75, wristX, wristY);
    // Tiny thumb claw spur
    ctx.lineTo(wristX + size * 0.03, wristY - size * 0.06);
    ctx.lineTo(wristX + size * 0.06, wristY + size * 0.01);
    // Wrist -> Wingtip (handwing leading edge)
    ctx.quadraticCurveTo((wristX + tipX) * 0.52, (wristY + tipY) * 0.5 - size * 0.05, tipX, tipY);
    // Wingtip -> 3rd digit scallop
    ctx.quadraticCurveTo(tipX * 0.88, d3y - size * 0.03, d3x, d3y);
    // 3rd digit -> 4th digit scallop
    ctx.quadraticCurveTo((d3x + d4x) * 0.52, d3y * 0.5 + d4y * 0.5 - size * 0.05, d4x, d4y);
    // 4th digit -> ankle/flank membrane
    ctx.quadraticCurveTo((d4x + ankleX) * 0.5, d4y * 0.5 + ankleY * 0.5 - size * 0.04, ankleX, ankleY);
    // Flank into tail uropatagium
    ctx.lineTo(-size * 0.16, size * 0.14);
    ctx.lineTo(-size * 0.02, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Near wing & slightly foreshortened far wing for 3/4 airborne silhouette depth
  drawWing(1, 1.0);
  drawWing(-1, 0.76);

  // Compact body, head, and pointed ears
  ctx.beginPath();
  ctx.moveTo(size * 0.19, 0); // nose
  ctx.lineTo(size * 0.14, -size * 0.055);
  ctx.lineTo(size * 0.11, -size * 0.12); // upper ear tip
  ctx.lineTo(size * 0.08, -size * 0.05);
  ctx.quadraticCurveTo(-size * 0.06, -size * 0.075, -size * 0.21, 0); // tail point
  ctx.quadraticCurveTo(-size * 0.06, size * 0.075, size * 0.08, size * 0.05);
  ctx.lineTo(size * 0.11, size * 0.11); // lower ear tip
  ctx.lineTo(size * 0.14, size * 0.05);
  ctx.closePath();
  ctx.fill();

  // Subtle moonlight rim highlight along leading wing edge so silhouette separates cleanly from dark forest
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(148, 174, 168, 0.28)';
  ctx.lineWidth = Math.max(0.55, size * 0.025);
  ctx.beginPath();
  ctx.moveTo(size * 0.06, size * 0.04);
  ctx.quadraticCurveTo(wristX * 0.55, wristY * 0.75, wristX, wristY);
  ctx.quadraticCurveTo((wristX + tipX) * 0.52, (wristY + tipY) * 0.5 - size * 0.05, tipX, tipY);
  ctx.stroke();

  ctx.restore();
}

function createBat(depth, width, height, dirOverride = null) {
  const dir = dirOverride ?? (Math.random() > 0.45 ? 1 : -1);
  // depth: 0 = distant misty, 1 = mid-ground, 2 = rare foreground blurred swoop
  const size =
    depth === 0
      ? 13 + Math.random() * 6
      : depth === 1
      ? 23 + Math.random() * 10
      : 40 + Math.random() * 14;

  const speedX =
    depth === 0
      ? 0.55 + Math.random() * 0.45
      : depth === 1
      ? 1.35 + Math.random() * 0.95
      : 2.55 + Math.random() * 1.15;

  const startY =
    depth === 0
      ? height * (0.09 + Math.random() * 0.24)
      : depth === 1
      ? height * (0.18 + Math.random() * 0.48)
      : height * (0.24 + Math.random() * 0.48);

  const margin = size * 3 + 40;
  return {
    depth,
    dir,
    size,
    x: dir > 0 ? -margin : width + margin,
    y: startY,
    baseY: startY,
    vx: speedX * dir,
    curveSlope: (Math.random() - 0.5) * (depth === 2 ? 0.55 : 0.26),
    bobAmp: depth === 0 ? 4 + Math.random() * 4 : depth === 1 ? 8 + Math.random() * 7 : 13 + Math.random() * 8,
    bobFreq: 0.0014 + Math.random() * 0.0012,
    flapPhase: Math.random() * Math.PI * 2,
    flapSpeed: depth === 0 ? 0.24 : depth === 1 ? 0.28 + Math.random() * 0.07 : 0.23,
    isGliding: false,
    nextGlideChangeAt: performance.now() + 900 + Math.random() * 1800,
    age: 0,
    alpha:
      depth === 0
        ? 0.46 + Math.random() * 0.16
        : depth === 1
        ? 0.78 + Math.random() * 0.14
        : 0.86 + Math.random() * 0.1,
    blur: depth === 2 ? 2.6 : depth === 0 ? 0.7 : 0,
    color: depth === 0 ? '36, 54, 50' : '8, 12, 13',
  };
}

/**
 * Hero / Front-Page Organic Flying Bats Canvas.
 * Pauses completely when scrolled past Hero or when overlays are open.
 */
export default function FrontBatsCanvas({ active = true, cursorPlaneRef = null }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (!active) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return undefined;
    }

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const syncSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };
    syncSize();

    const bats = [];
    // Seed 3 bats across depth planes for immediate organic atmosphere on Hero load
    const b0 = createBat(0, width, height, 1);
    b0.x = width * 0.22;
    b0.y = b0.baseY = height * 0.18;
    const b1 = createBat(1, width, height, -1);
    b1.x = width * 0.76;
    b1.y = b1.baseY = height * 0.29;
    const b2 = createBat(0, width, height, 1);
    b2.x = width * 0.62;
    b2.y = b2.baseY = height * 0.14;
    bats.push(b0, b1, b2);

    let nextSpawnAt = performance.now() + 1800;

    const onResize = () => syncSize();
    window.addEventListener('resize', onResize);

    let rafId = null;
    let lastNow = performance.now();

    const render = (now) => {
      const dt = Math.min(48, now - lastNow);
      lastNow = now;
      const dtScale = dt / 16.667;

      // Director: spawn lone silhouettes or small 2-3 bat staggered clusters irregularly
      if (now >= nextSpawnAt && bats.length < 5) {
        const roll = Math.random();
        if (roll < 0.24 && bats.length <= 3) {
          // Small staggered cluster of 2-3 distant/mid bats
          const clusterDir = Math.random() > 0.5 ? 1 : -1;
          const clusterCount = Math.random() > 0.5 ? 3 : 2;
          const clusterY = height * (0.16 + Math.random() * 0.34);
          for (let c = 0; c < clusterCount; c += 1) {
            const cb = createBat(c === 0 ? 1 : 0, width, height, clusterDir);
            cb.x -= clusterDir * c * (65 + Math.random() * 45);
            cb.y = cb.baseY = clusterY + (Math.random() - 0.5) * 54;
            bats.push(cb);
          }
          nextSpawnAt = now + 4800 + Math.random() * 4200;
        } else {
          const depthRoll = Math.random();
          const depth = depthRoll < 0.42 ? 0 : depthRoll < 0.84 ? 1 : 2;
          bats.push(createBat(depth, width, height));
          nextSpawnAt = now + 2600 + Math.random() * 3600;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cursorX = cursorPlaneRef ? cursorPlaneRef.current.x : 0;
      const cursorY = cursorPlaneRef ? cursorPlaneRef.current.y : 0;

      for (let i = bats.length - 1; i >= 0; i -= 1) {
        const b = bats[i];
        b.age += dt;

        // Alternate between flapping wingbeats and brief natural glides
        if (now >= b.nextGlideChangeAt) {
          b.isGliding = !b.isGliding;
          b.nextGlideChangeAt =
            now + (b.isGliding ? 320 + Math.random() * 580 : 1100 + Math.random() * 1900);
        }

        if (!b.isGliding) {
          b.flapPhase += b.flapSpeed * dtScale;
        } else {
          // Settle gently toward level glide pose
          b.flapPhase += (0.35 - Math.sin(b.flapPhase)) * 0.08 * dtScale;
        }

        // Asymmetric power stroke vs upstroke timing
        const rawSin = Math.sin(b.flapPhase);
        const flapVal = rawSin >= 0 ? Math.pow(rawSin, 0.82) : -Math.pow(-rawSin, 1.18);
        const foldRatio = b.isGliding ? 0.12 : Math.max(0, -flapVal) * 0.22;

        // Coupled vertical thrust & curving flight path
        const prevY = b.y;
        b.x += b.vx * dtScale;
        b.baseY += b.curveSlope * dtScale;
        const thrustBob = b.isGliding ? 0 : -flapVal * 1.45;
        b.y =
          b.baseY +
          Math.sin(now * b.bobFreq + b.depth * 2.1) * b.bobAmp +
          thrustBob;

        const dy = b.y - prevY;
        const pitch = Math.atan2(dy, Math.abs(b.vx) * dtScale + 0.001) * 0.45;

        const margin = b.size * 3.5 + 80;
        if ((b.dir > 0 && b.x > width + margin) || (b.dir < 0 && b.x < -margin)) {
          bats.splice(i, 1);
          continue;
        }

        const parallaxX = cursorX * (b.depth === 0 ? 4 : b.depth === 1 ? 10 : 18);
        const parallaxY = cursorY * (b.depth === 0 ? 3 : b.depth === 1 ? 7 : 12);

        ctx.save();
        ctx.translate(b.x - parallaxX, b.y - parallaxY);
        ctx.scale(b.dir, 1);
        ctx.rotate(pitch);
        ctx.fillStyle = `rgba(${b.color}, ${b.alpha})`;
        drawRealisticBat(ctx, b.size, flapVal, foldRatio, b.blur);
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, cursorPlaneRef]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="front-bats-canvas"
    />
  );
}
