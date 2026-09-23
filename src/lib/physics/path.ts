/**
 * 2D path utilities: cubic Béziers with analytic curvature, and resampling
 * by arc length.  Everything here is pure math — no three.js — so it is
 * unit-testable and reusable for both the corner lab and real track data.
 *
 * Coordinates are metres in the horizontal plane: x to the right, y "forward"
 * (we map y -> -z when rendering in three.js).
 */

export type Vec2 = { x: number; y: number };

export type PathSample = {
  x: number;
  y: number;
  /** cumulative arc length from the start, m */
  s: number;
  /** unsigned curvature 1/R, 1/m */
  kappa: number;
  /** signed curvature: +ve = turning left (counter-clockwise) */
  kappaSigned: number;
  /** unit tangent */
  tx: number;
  ty: number;
};

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, y: a.y * k });
export const len = (a: Vec2) => Math.hypot(a.x, a.y);
export const norm = (a: Vec2): Vec2 => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
};

export type CubicBezier = { p0: Vec2; p1: Vec2; p2: Vec2; p3: Vec2 };

export function bezierPoint(b: CubicBezier, t: number): Vec2 {
  const u = 1 - t;
  const w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t;
  return {
    x: w0 * b.p0.x + w1 * b.p1.x + w2 * b.p2.x + w3 * b.p3.x,
    y: w0 * b.p0.y + w1 * b.p1.y + w2 * b.p2.y + w3 * b.p3.y,
  };
}

export function bezierD1(b: CubicBezier, t: number): Vec2 {
  const u = 1 - t;
  return {
    x: 3 * u * u * (b.p1.x - b.p0.x) + 6 * u * t * (b.p2.x - b.p1.x) + 3 * t * t * (b.p3.x - b.p2.x),
    y: 3 * u * u * (b.p1.y - b.p0.y) + 6 * u * t * (b.p2.y - b.p1.y) + 3 * t * t * (b.p3.y - b.p2.y),
  };
}

export function bezierD2(b: CubicBezier, t: number): Vec2 {
  const u = 1 - t;
  return {
    x: 6 * u * (b.p2.x - 2 * b.p1.x + b.p0.x) + 6 * t * (b.p3.x - 2 * b.p2.x + b.p1.x),
    y: 6 * u * (b.p2.y - 2 * b.p1.y + b.p0.y) + 6 * t * (b.p3.y - 2 * b.p2.y + b.p1.y),
  };
}

/** Signed curvature of a parametric curve: (x'y'' - y'x'') / |r'|^3 */
export function bezierCurvature(b: CubicBezier, t: number): number {
  const d1 = bezierD1(b, t);
  const d2 = bezierD2(b, t);
  const denom = Math.pow(d1.x * d1.x + d1.y * d1.y, 1.5) || 1e-9;
  return (d1.x * d2.y - d1.y * d2.x) / denom;
}

/**
 * Sample a chain of Béziers at (approximately) uniform arc-length spacing.
 * We first sample densely in t, accumulate length, then walk that table
 * emitting a point every `ds` metres and interpolating curvature/tangent.
 */
export function sampleChain(chain: CubicBezier[], ds = 0.5, dense = 400): PathSample[] {
  type Raw = { x: number; y: number; s: number; k: number; tx: number; ty: number };
  const raw: Raw[] = [];
  let s = 0;
  let prev: Vec2 | null = null;
  for (const b of chain) {
    for (let i = 0; i <= dense; i++) {
      if (i === 0 && raw.length > 0) continue; // skip duplicate joint point
      const t = i / dense;
      const p = bezierPoint(b, t);
      if (prev) s += Math.hypot(p.x - prev.x, p.y - prev.y);
      const d1 = norm(bezierD1(b, t));
      raw.push({ x: p.x, y: p.y, s, k: bezierCurvature(b, t), tx: d1.x, ty: d1.y });
      prev = p;
    }
  }
  const total = s;
  const out: PathSample[] = [];
  let j = 0;
  for (let target = 0; target <= total; target += ds) {
    while (j < raw.length - 2 && raw[j + 1].s < target) j++;
    const a = raw[j], b = raw[Math.min(j + 1, raw.length - 1)];
    const span = b.s - a.s || 1;
    const f = Math.min(1, Math.max(0, (target - a.s) / span));
    const k = a.k + (b.k - a.k) * f;
    const tx = a.tx + (b.tx - a.tx) * f, ty = a.ty + (b.ty - a.ty) * f;
    const tl = Math.hypot(tx, ty) || 1;
    out.push({
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      s: target,
      kappa: Math.abs(k),
      kappaSigned: k,
      tx: tx / tl,
      ty: ty / tl,
    });
  }
  return out;
}

/**
 * Curvature of an arbitrary polyline (used for real track centrelines).
 * Three-point circle fit, then a light moving-average so a noisy GPS-style
 * line does not produce spiky speed limits.
 */
export function polylineSamples(points: Vec2[], smooth = 3): PathSample[] {
  const n = points.length;
  const s = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  const k = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1];
    const ab = sub(b, a), bc = sub(c, b);
    const cross = ab.x * bc.y - ab.y * bc.x;
    const la = len(ab), lb = len(bc), lc = len(sub(c, a));
    const denom = la * lb * lc || 1e-9;
    k[i] = (2 * cross) / denom; // signed curvature of circumscribed circle
  }
  const ks = k.map((_, i) => {
    let acc = 0, cnt = 0;
    for (let j = -smooth; j <= smooth; j++) {
      const idx = i + j;
      if (idx >= 0 && idx < n) { acc += k[idx]; cnt++; }
    }
    return acc / cnt;
  });
  return points.map((p, i) => {
    const nx = points[Math.min(i + 1, n - 1)], px = points[Math.max(i - 1, 0)];
    const t = norm(sub(nx, px));
    return { x: p.x, y: p.y, s: s[i], kappa: Math.abs(ks[i]), kappaSigned: ks[i], tx: t.x, ty: t.y };
  });
}
