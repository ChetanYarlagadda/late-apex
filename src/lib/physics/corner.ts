import {
  type CubicBezier,
  type PathSample,
  type Vec2,
  add,
  sampleChain,
  scale,
  sub,
  len,
} from "./path";
import { type CarModel, type SpeedProfile, computeSpeedProfile } from "./speedProfile";

/**
 * A single corner: entry straight -> constant-radius arc (right-hander) ->
 * exit straight, plus the machinery to draw lines through it and find the
 * fastest one.
 *
 * Frame: x to the right, y forward.  The car enters travelling +y along
 * x = 0, turns right (clockwise) by `angle`, and leaves along the exit
 * straight.  Everything is in metres.
 */
export type CornerSpec = {
  /** centreline radius of the arc, m */
  radius: number;
  /** corner angle, radians */
  angle: number;
  /** track width, m */
  width: number;
  /** straight before the corner (where the car arrives at speed), m */
  entry: number;
  /** straight after the corner — the longer it is, the more exit speed matters */
  exit: number;
};

export type CornerGeometry = CornerSpec & {
  center: Vec2;
  /** centreline samples through the whole corner (for meshing) */
  centre: PathSample[];
  arcStart: Vec2;
  arcEnd: Vec2;
  dirOut: Vec2;
  normalOutLeft: Vec2;
  innerRadius: number;
  outerRadius: number;
};

const EDGE_MARGIN = 0.6; // keep the car's centre this far inside the painted edge

export function buildCorner(spec: CornerSpec): CornerGeometry {
  const { radius, angle, width, entry, exit } = spec;
  const center = { x: radius, y: 0 };
  const arcStart = { x: 0, y: 0 };
  const arcEnd = { x: radius - radius * Math.cos(angle), y: radius * Math.sin(angle) };
  const dirOut = { x: Math.sin(angle), y: Math.cos(angle) };
  const normalOutLeft = { x: -Math.cos(angle), y: Math.sin(angle) };
  const chain = [
    line({ x: 0, y: -entry }, arcStart),
    ...arcToBeziers(center, radius, Math.PI, Math.PI - angle),
    line(arcEnd, add(arcEnd, scale(dirOut, exit))),
  ];
  return {
    ...spec,
    center,
    centre: sampleChain(chain, 1),
    arcStart,
    arcEnd,
    dirOut,
    normalOutLeft,
    innerRadius: radius - width / 2,
    outerRadius: radius + width / 2,
  };
}

/** A straight segment as a degenerate cubic Bézier. */
export function line(a: Vec2, b: Vec2): CubicBezier {
  return { p0: a, p1: add(a, scale(sub(b, a), 1 / 3)), p2: add(a, scale(sub(b, a), 2 / 3)), p3: b };
}

/** Approximate a circular arc (from a0 to a1, either direction) with ≤90° cubic Béziers. */
export function arcToBeziers(c: Vec2, r: number, a0: number, a1: number): CubicBezier[] {
  const total = a1 - a0;
  const segs = Math.max(1, Math.ceil(Math.abs(total) / (Math.PI / 2)));
  const step = total / segs;
  const k = (4 / 3) * Math.tan(step / 4);
  const out: CubicBezier[] = [];
  for (let i = 0; i < segs; i++) {
    const s = a0 + step * i, e = s + step;
    const p0 = { x: c.x + r * Math.cos(s), y: c.y + r * Math.sin(s) };
    const p3 = { x: c.x + r * Math.cos(e), y: c.y + r * Math.sin(e) };
    const p1 = { x: p0.x - r * k * Math.sin(s), y: p0.y + r * k * Math.cos(s) };
    const p2 = { x: p3.x + r * k * Math.sin(e), y: p3.y - r * k * Math.cos(e) };
    out.push({ p0, p1, p2, p3 });
  }
  return out;
}

/** Signed distance of a point from the track centreline (0 = on the centreline). */
export function distanceFromCentre(g: CornerGeometry, p: Vec2): number {
  // entry straight: x = 0, y in [-entry, 0]
  let best = Infinity;
  if (p.y <= 0) best = Math.min(best, Math.hypot(p.x, Math.max(0, -p.y - g.entry)) );
  // arc
  const d = sub(p, g.center);
  let ang = Math.atan2(d.y, d.x);
  if (ang < 0) ang += Math.PI * 2;
  const aEnd = Math.PI - g.angle; // arc spans [aEnd, PI] going clockwise from PI
  const inArc = ang <= Math.PI && ang >= aEnd - 1e-9;
  if (inArc) best = Math.min(best, Math.abs(len(d) - g.radius));
  // exit straight
  const rel = sub(p, g.arcEnd);
  const along = rel.x * g.dirOut.x + rel.y * g.dirOut.y;
  const across = rel.x * g.normalOutLeft.x + rel.y * g.normalOutLeft.y;
  if (along >= 0) best = Math.min(best, Math.hypot(across, Math.max(0, along - g.exit)));
  // endpoints, for safety
  best = Math.min(best, len(sub(p, g.arcStart)), len(sub(p, g.arcEnd)));
  return best;
}

export function offTrackCount(g: CornerGeometry, samples: PathSample[]): number {
  const limit = g.width / 2 - EDGE_MARGIN * 0.5;
  let n = 0;
  for (const s of samples) if (distanceFromCentre(g, s) > limit) n++;
  return n;
}

// ---------------------------------------------------------------------------
// Lines through the corner
// ---------------------------------------------------------------------------

export type RacingLineParams = {
  /** 0 = apex at the very start of the arc (early), 1 = at the end (late) */
  apex: number;
  /** turn-in distance before the arc start, m */
  turnIn: number;
  /** track-out distance after the arc end, m */
  trackOut: number;
  /** Bézier handle factor — how "round" the line is */
  handle?: number;
};

/** The racing line: outer edge -> apex on the inner edge -> outer edge. */
export function racingLineChain(g: CornerGeometry, p: RacingLineParams): CubicBezier[] {
  const m = EDGE_MARGIN;
  const h = p.handle ?? 0.45;
  const half = g.width / 2;
  const phi = p.apex * g.angle;
  const rIn = g.innerRadius + m;

  const E: Vec2 = { x: -(half - m), y: -p.turnIn }; // outer edge of entry straight
  const tE: Vec2 = { x: 0, y: 1 };
  const A: Vec2 = { x: g.radius - rIn * Math.cos(phi), y: rIn * Math.sin(phi) };
  const tA: Vec2 = { x: Math.sin(phi), y: Math.cos(phi) };
  const X: Vec2 = add(add(g.arcEnd, scale(g.dirOut, p.trackOut)), scale(g.normalOutLeft, half - m));
  const tX = g.dirOut;

  const c1 = len(sub(A, E)) * h;
  const c2 = len(sub(X, A)) * h;
  const seg1: CubicBezier = { p0: E, p1: add(E, scale(tE, c1)), p2: sub(A, scale(tA, c1)), p3: A };
  const seg2: CubicBezier = { p0: A, p1: add(A, scale(tA, c2)), p2: sub(X, scale(tX, c2)), p3: X };

  const start: Vec2 = { x: E.x, y: -g.entry };
  const end: Vec2 = add(X, scale(g.dirOut, Math.max(0, g.exit - p.trackOut)));
  return [line(start, E), seg1, seg2, line(X, end)];
}

/** A line that stays a constant offset from the centreline (middle of road, hugging inside…). */
export function offsetLineChain(g: CornerGeometry, offset: number): CubicBezier[] {
  // offset > 0 = towards the inside (right) of this right-hander
  const r = g.radius - offset;
  const start = { x: offset, y: -g.entry };
  const arcS = { x: offset, y: 0 };
  const arcE = { x: g.radius - r * Math.cos(g.angle), y: r * Math.sin(g.angle) };
  return [
    line(start, arcS),
    ...arcToBeziers(g.center, r, Math.PI, Math.PI - g.angle),
    line(arcE, add(arcE, scale(g.dirOut, g.exit))),
  ];
}

export type LineResult = {
  samples: PathSample[];
  profile: SpeedProfile;
  offTrack: number;
  params?: RacingLineParams;
};

export function evaluateChain(g: CornerGeometry, chain: CubicBezier[], car: CarModel, vEntry?: number): LineResult {
  const samples = sampleChain(chain, 1, 120);
  const profile = computeSpeedProfile(samples, car, { vEntry });
  return { samples, profile, offTrack: offTrackCount(g, samples) };
}

/**
 * For a chosen apex position, find the turn-in / track-out distances that
 * give the lowest time from the start of the entry straight to the end of
 * the exit straight without leaving the road.  Small grid search — the
 * problem is 2-D and each evaluation is a few hundred samples.
 */
export function bestLineForApex(
  g: CornerGeometry,
  car: CarModel,
  apex: number,
  vEntry?: number,
): LineResult {
  const R = g.outerRadius;
  const turnIns = range(0.2 * R, Math.min(g.entry - 5, 3.2 * R), 9);
  const trackOuts = range(0.2 * R, Math.min(g.exit - 5, 4.0 * R), 9);
  let best: LineResult | null = null;
  for (const ti of turnIns) {
    for (const to of trackOuts) {
      const params = { apex, turnIn: ti, trackOut: to };
      const r = evaluateChain(g, racingLineChain(g, params), car, vEntry);
      r.params = params;
      if (!best) { best = r; continue; }
      // legal lines beat illegal ones; among equals, faster wins
      const legal = r.offTrack === 0, bestLegal = best.offTrack === 0;
      if (legal && !bestLegal) best = r;
      else if (legal === bestLegal) {
        if (!legal && r.offTrack < best.offTrack) best = r;
        else if (r.offTrack === best.offTrack && r.profile.totalTime < best.profile.totalTime) best = r;
      }
    }
  }
  return best!;
}

/** Scan apex positions and return the fastest legal line overall. */
export function bestLineOverall(g: CornerGeometry, car: CarModel, vEntry?: number) {
  let best: LineResult | null = null;
  for (const a of range(0.2, 0.85, 14)) {
    const r = bestLineForApex(g, car, a, vEntry);
    if (!best || (r.offTrack === 0 && (best.offTrack > 0 || r.profile.totalTime < best.profile.totalTime))) best = r;
  }
  return best!;
}

function range(a: number, b: number, n: number) {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(a + ((b - a) * i) / (n - 1));
  return out;
}
