import { polylineSamples, type PathSample } from "./physics/path";
import { computeSpeedProfile, type CarModel, type SpeedProfile } from "./physics/speedProfile";

/**
 * Track data as exported by scripts/parse_ai_line.py, plus the derived lap.
 *
 * Path frame: x, y = horizontal (AC's x and z), h = height.  Widths are the
 * distance from the racing line to each edge, so the line is NOT the centre
 * of the road — that is what lets the track render with the real line on it.
 */
export type TrackPoint = { x: number; y: number; h: number; s: number; wl: number; wr: number; aiSpeed: number };

export type TrackData = {
  name: string;
  source: string;
  length: number;
  points: TrackPoint[];
};

export async function loadTrack(url: string): Promise<TrackData> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`failed to load ${url}: ${res.status}`);
  const raw = (await res.json()) as { name: string; source: string; length: number; columns: string[]; points: number[][] };
  const idx = Object.fromEntries(raw.columns.map((c, i) => [c, i])) as Record<keyof TrackPoint, number>;
  const points = raw.points.map((p) => ({
    x: p[idx.x], y: p[idx.y], h: p[idx.h], s: p[idx.s], wl: p[idx.wl], wr: p[idx.wr], aiSpeed: p[idx.aiSpeed],
  }));
  return { name: raw.name, source: raw.source, length: raw.length, points };
}

export type Lap = {
  samples: PathSample[];
  profile: SpeedProfile;
  /** lap time, s */
  time: number;
  vMax: number;
};

/**
 * Simulate a lap on the racing line.  The track is a loop, so we run the
 * profile twice and keep the second pass: by then the start speed equals the
 * speed the car arrives with at the end of the previous lap.
 */
export function simulateLap(track: TrackData, car: CarModel): Lap {
  const pts = track.points.map((p) => ({ x: p.x, y: p.y }));
  const samples = polylineSamples(pts, 4);
  // gradient matters on the Nordschleife: steep climbs cost acceleration, descents add it.
  // (kept out of the profile for now — the AI line's speeds already reflect it and a
  // gradient-aware profile is a good next exercise: add g·sin(slope) to engineAccel.)
  const first = computeSpeedProfile(samples, car, { vEntry: 40 });
  const profile = computeSpeedProfile(samples, car, { vEntry: first.exitSpeed });
  let vMax = 0;
  for (const p of profile.points) if (p.v > vMax) vMax = p.v;
  return { samples, profile, time: profile.totalTime, vMax };
}

/** A lap driven at the AI line's own speed targets (what Assetto Corsa's AI does). */
export function aiLap(track: TrackData): Lap {
  const pts = track.points.map((p) => ({ x: p.x, y: p.y }));
  const samples = polylineSamples(pts, 4);
  const points = track.points.map((p, i) => ({
    s: p.s, v: p.aiSpeed, t: 0, aLong: 0, aLat: p.aiSpeed * p.aiSpeed * samples[i].kappa, throttle: 0, brake: 0, vLim: p.aiSpeed,
  }));
  let t = 0, minSpeed = Infinity, minSpeedS = 0, vMax = 0;
  for (let i = 0; i < points.length; i++) {
    points[i].t = t;
    if (i < points.length - 1) {
      const ds = points[i + 1].s - points[i].s;
      const a = (points[i + 1].v ** 2 - points[i].v ** 2) / (2 * Math.max(ds, 0.1));
      points[i].aLong = a;
      points[i].throttle = a > 0 ? Math.min(1, a / 6) : 0;
      points[i].brake = a < 0 ? Math.min(1, -a / 14) : 0;
      t += ds / ((points[i].v + points[i + 1].v) / 2);
    }
    if (points[i].v < minSpeed) { minSpeed = points[i].v; minSpeedS = points[i].s; }
    if (points[i].v > vMax) vMax = points[i].v;
  }
  return {
    samples,
    profile: { points, totalTime: t, minSpeed, minSpeedS, exitSpeed: points[points.length - 1].v, brakingPointS: null, fullThrottleS: null },
    time: t,
    vMax,
  };
}

/** Index of the track point closest to a lap distance. */
export function indexAtDistance(track: TrackData, s: number) {
  const pts = track.points;
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].s <= s) lo = mid; else hi = mid;
  }
  return lo;
}

export function formatLapTime(sec: number) {
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}
