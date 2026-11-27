import { createSeededRng } from './gothicAtmosphere';

const textureCache = new Map();

function evalQuad(p0, cp, p1, t) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * cp.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * cp.y + t * t * p1.y,
  };
}

function drawTornSilkSheet(ctx, cx, cy, rx, ry, angle, alpha, rng) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(1, ry / Math.max(1, rx));

  const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  grad.addColorStop(0, `rgba(192, 208, 203, ${alpha})`);
  grad.addColorStop(0.45, `rgba(155, 174, 169, ${alpha * 0.58})`);
  grad.addColorStop(0.82, `rgba(127, 145, 140, ${alpha * 0.16})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  const pts = 10;
  for (let i = 0; i <= pts; i += 1) {
    const a = (i / pts) * Math.PI * 2;
    const rad = rx * (0.68 + rng() * 0.45);
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawVariegatedCurve(ctx, p0, cp, p1, width, baseAlpha, rng) {
  const grad = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
  const a1 = baseAlpha * (0.55 + rng() * 0.45);
  const a2 = baseAlpha * (0.85 + rng() * 0.35);
  const a3 = baseAlpha * (0.38 + rng() * 0.55);

  grad.addColorStop(0, `rgba(197, 210, 206, ${a1.toFixed(3)})`);
  grad.addColorStop(0.42 + rng() * 0.18, `rgba(208, 220, 216, ${Math.min(0.85, a2).toFixed(3)})`);
  grad.addColorStop(1, `rgba(127, 145, 140, ${a3.toFixed(3)})`);

  ctx.strokeStyle = grad;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.quadraticCurveTo(cp.x, cp.y, p1.x, p1.y);
  ctx.stroke();
}

/**
 * Generates an aged, tangled, fibrous gossamer cobweb canvas texture on pure #000000
 * designed for CSS `mix-blend-mode: screen`.
 */
function renderGossamerTexture({ kind, variant }) {
  const specs = {
    corner: { w: 230, h: 175, filaments: 170, sheets: 7, dust: 34, frayed: 8 },
    letter: { w: 108, h: 58, filaments: 115, sheets: 4, dust: 18, frayed: 5 },
    wisp: { w: 86, h: 48, filaments: 92, sheets: 3, dust: 14, frayed: 5 },
  };
  const spec = specs[kind] || specs.letter;
  const { w, h } = spec;

  const seed =
    kind.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17) + variant * 7919;
  const rng = createSeededRng(seed);

  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Transparent canvas so cobwebs never create dark boxes regardless of CSS stacking contexts
  ctx.clearRect(0, 0, w, h);

  // 1. Define asymmetrical primary anchor ropes pinned strictly flush to edge/corner
  const ropes = [];
  const addRope = (x0, y0, x1, y1, sagRatio = 0.22, width = 1.05, alpha = 0.54) => {
    const chord = Math.hypot(x1 - x0, y1 - y0);
    const cp = {
      x: (x0 + x1) * 0.5 + (rng() - 0.5) * chord * 0.12,
      y: (y0 + y1) * 0.5 + Math.max(6, chord * sagRatio) + (rng() - 0.3) * 5,
    };
    ropes.push({ p0: { x: x0, y: y0 }, cp, p1: { x: x1, y: y1 }, width, alpha });
  };

  if (kind === 'corner') {
    // Strictly flush top-left corner anchors (x=0 or y=0 with zero gap)
    const count = 5 + (variant % 2);
    for (let i = 0; i < count; i += 1) {
      const topX = i < 3 ? w * (0.08 + rng() * 0.32) : w * (0.36 + rng() * 0.54);
      const sideY = i < 3 ? h * (0.16 + rng() * 0.34) : h * (0.42 + rng() * 0.44);
      addRope(0, sideY, topX, 0, 0.2 + rng() * 0.14, 0.85 + rng() * 0.45, 0.44 + rng() * 0.2);
    }
    addRope(0, h * 0.32, w * 0.64, 0, 0.18, 0.85, 0.4);
    addRope(0, h * 0.62, w * 0.42, h * 0.14, 0.22, 0.72, 0.34);
  } else if (kind === 'letter') {
    // Compact corner cluster anchored flush to top-left corner (flipped via CSS for TR)
    addRope(0, h * 0.72, w * 0.84, 2, 0.2, 0.85, 0.5);
    addRope(2, h * 0.18, w * 0.9, h * 0.54, 0.22, 0.78, 0.44);
    addRope(w * 0.24, 0, w * 0.66, h * 0.8, 0.2, 0.7, 0.38);
  } else {
    // Tiny CTA edge wisp anchored neatly along lower/right corner
    addRope(4, h * 0.86, w * 0.92, h * 0.2, 0.2, 0.82, 0.5);
    addRope(w * 0.28, h * 0.88, w * 0.96, h * 0.48, 0.22, 0.72, 0.44);
    addRope(w * 0.18, h * 0.36, w * 0.78, h * 0.82, 0.18, 0.65, 0.36);
  }

  // 2. Soft stretched silk veils / torn gauze blotches along clustered regions
  for (let s = 0; s < spec.sheets; s += 1) {
    const r = ropes[s % ropes.length];
    const pt = evalQuad(r.p0, r.cp, r.p1, 0.18 + rng() * 0.64);
    drawTornSilkSheet(
      ctx,
      pt.x + (rng() - 0.5) * 26,
      pt.y + (rng() - 0.5) * 18,
      20 + rng() * (w * 0.18),
      10 + rng() * (h * 0.14),
      (rng() - 0.5) * Math.PI,
      0.045 + rng() * 0.055,
      rng
    );
  }

  // 3. Draw primary tension ropes
  ropes.forEach((r) => {
    drawVariegatedCurve(ctx, r.p0, r.cp, r.p1, r.width, r.alpha, rng);
  });

  // 4. Dense chaotic web of hundreds of intersecting ultra-fine micro-filaments
  const intermediatePts = [];
  for (let i = 0; i < spec.filaments; i += 1) {
    const rA = ropes[Math.floor(rng() * ropes.length)];
    const rB = ropes[Math.floor(rng() * ropes.length)];

    let pA;
    let pB;
    if (intermediatePts.length > 14 && rng() < 0.34) {
      pA = intermediatePts[Math.floor(rng() * intermediatePts.length)];
      pB = evalQuad(rB.p0, rB.cp, rB.p1, rng());
    } else {
      pA = evalQuad(rA.p0, rA.cp, rA.p1, rng());
      pB = evalQuad(rB.p0, rB.cp, rB.p1, rng());
    }

    const dist = Math.hypot(pB.x - pA.x, pB.y - pA.y);
    if (dist < 4 || dist > Math.max(w, h) * 0.92) continue;

    // Tiny localized jitter creates ragged intersections rather than clean chords
    const jA = { x: pA.x + (rng() - 0.5) * 7, y: pA.y + (rng() - 0.5) * 7 };
    const jB = { x: pB.x + (rng() - 0.5) * 7, y: pB.y + (rng() - 0.5) * 7 };
    const cp = {
      x: (jA.x + jB.x) * 0.5 + (rng() - 0.5) * dist * 0.18,
      y: (jA.y + jB.y) * 0.5 + dist * (0.1 + rng() * 0.24),
    };

    if (intermediatePts.length < 70 && rng() < 0.35) {
      intermediatePts.push(evalQuad(jA, cp, jB, 0.3 + rng() * 0.4));
    }

    drawVariegatedCurve(
      ctx,
      jA,
      cp,
      jB,
      0.24 + rng() * 0.34,
      0.12 + rng() * 0.28,
      rng
    );
  }

  // 5. Frayed loose broken silk wisps curling downward from torn intersections
  for (let f = 0; f < spec.frayed; f += 1) {
    const r = ropes[Math.floor(rng() * ropes.length)];
    const start = evalQuad(r.p0, r.cp, r.p1, 0.22 + rng() * 0.58);
    const len = 18 + rng() * (h * 0.34);
    const end = {
      x: start.x + (rng() - 0.35) * len * 0.72,
      y: Math.min(h - 3, start.y + len),
    };
    const cp = {
      x: start.x + (end.x - start.x) * 0.35 + (rng() - 0.5) * 14,
      y: start.y + len * 0.55,
    };

    const g = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
    g.addColorStop(0, `rgba(197, 210, 206, ${(0.28 + rng() * 0.22).toFixed(3)})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.35 + rng() * 0.3;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(cp.x, cp.y, end.x, end.y);
    ctx.stroke();
  }

  // 6. Tiny trapped dust motes & lint particles along silk fibers
  for (let d = 0; d < spec.dust; d += 1) {
    const r = ropes[Math.floor(rng() * ropes.length)];
    const pt = evalQuad(r.p0, r.cp, r.p1, 0.1 + rng() * 0.8);
    const dx = pt.x + (rng() - 0.5) * 32;
    const dy = pt.y + (rng() - 0.5) * 24;
    if (dx < 2 || dx > w - 2 || dy < 2 || dy > h - 2) continue;
    ctx.fillStyle = `rgba(210, 224, 219, ${(0.16 + rng() * 0.42).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(dx, dy, 0.35 + rng() * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. Softly feather open borders using destination-out alpha erasing
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const fadeSize = 14;

  if (kind !== 'corner') {
    const topFade = ctx.createLinearGradient(0, 0, 0, fadeSize);
    topFade.addColorStop(0, 'rgba(0,0,0,1)');
    topFade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, w, fadeSize);
  }
  const bottomFade = ctx.createLinearGradient(0, h - fadeSize, 0, h);
  bottomFade.addColorStop(0, 'rgba(0,0,0,0)');
  bottomFade.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, h - fadeSize, w, fadeSize);

  const rightFade = ctx.createLinearGradient(w - fadeSize, 0, w, 0);
  rightFade.addColorStop(0, 'rgba(0,0,0,0)');
  rightFade.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = rightFade;
  ctx.fillRect(w - fadeSize, 0, fadeSize, h);

  if (kind !== 'corner') {
    const leftFade = ctx.createLinearGradient(0, 0, fadeSize, 0);
    leftFade.addColorStop(0, 'rgba(0,0,0,1)');
    leftFade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = leftFade;
    ctx.fillRect(0, 0, fadeSize, h);
  }
  ctx.restore();

  return {
    src: canvas.toDataURL('image/png'),
    width: w,
    height: h,
  };
}

export function getGossamerTexture(kind = 'corner', variant = 0) {
  const counts = { corner: 4, letter: 4, wisp: 3 };
  const idx = Math.abs(variant) % (counts[kind] || 4);
  const key = `${kind}:${idx}`;
  if (!textureCache.has(key)) {
    textureCache.set(key, renderGossamerTexture({ kind, variant: idx }));
  }
  return textureCache.get(key);
}
