import type { PathSample } from "./path";

/**
 * Quasi-steady-state speed profile — the same idea real lap-time simulators
 * use, stripped to its core:
 *
 *   1. At every point the tyres can give at most a_max = mu * g of total
 *      acceleration (the friction circle).  Cornering alone needs v^2 * kappa,
 *      so the corner speed limit is v_lim = sqrt(a_max / kappa).
 *   2. Forward pass: starting from the entry speed, accelerate as hard as the
 *      engine AND the remaining grip allow, never exceeding v_lim.
 *   3. Backward pass: starting from the end, brake as hard as the remaining
 *      grip allows, so we always arrive at each v_lim in time.
 *   4. The final profile is the minimum of both passes.  Time follows from
 *      distance / speed.
 *
 * "Remaining grip" is the friction circle: if cornering uses a_lat, only
 * sqrt(a_max^2 - a_lat^2) is left for braking or accelerating.  That single
 * line is why trail braking exists.
 */

export type CarModel = {
  /** peak tyre friction coefficient (road car ~1.0, GT3 ~1.4, F1 ~1.8+) */
  mu: number;
  /** kg */
  mass: number;
  /** W — engine power, limits acceleration at speed (a = P / (m v)) */
  power: number;
  /** m/s — cap for the straights */
  vMax: number;
  /** combined drag coefficient k in a_drag = k * v^2 (m^-1); ~0.0004 for a GT car */
  drag: number;
};

export const CARS: Record<string, CarModel & { name: string; note: string }> = {
  road: {
    name: "Road car",
    note: "Hot hatch on sport tyres — grip ~1.0 g",
    mu: 1.0,
    mass: 1400,
    power: 180e3,
    vMax: 65,
    drag: 0.00045,
  },
  gt3: {
    name: "GT3",
    note: "Slicks and aero — grip ~1.5 g at speed",
    mu: 1.5,
    mass: 1300,
    power: 400e3,
    vMax: 80,
    drag: 0.0006,
  },
  formula: {
    name: "Formula car",
    note: "Light, huge downforce — grip ~2.2 g",
    mu: 2.2,
    mass: 750,
    power: 550e3,
    vMax: 95,
    drag: 0.0009,
  },
};

export const G = 9.81;

export type ProfilePoint = {
  s: number;
  v: number; // m/s
  t: number; // s since start
  aLong: number; // m/s^2, +ve accelerating
  aLat: number; // m/s^2
  throttle: number; // 0..1
  brake: number; // 0..1
  vLim: number;
};

export type SpeedProfile = {
  points: ProfilePoint[];
  totalTime: number;
  minSpeed: number;
  minSpeedS: number;
  exitSpeed: number;
  /** s where braking begins (first point with brake > 0.05) */
  brakingPointS: number | null;
  /** s where the driver is back to full throttle after the slowest point */
  fullThrottleS: number | null;
};

export function engineAccel(car: CarModel, v: number) {
  const aPower = car.power / (car.mass * Math.max(v, 8)); // avoid divide-by-small at rest
  const aTraction = car.mu * G;
  return Math.max(0, Math.min(aPower, aTraction) - car.drag * v * v);
}

export function computeSpeedProfile(
  path: PathSample[],
  car: CarModel,
  opts: { vEntry?: number; vExitFree?: boolean } = {},
): SpeedProfile {
  const n = path.length;
  const aMax = car.mu * G;
  const vLim = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const k = path[i].kappa;
    vLim[i] = k > 1e-6 ? Math.min(car.vMax, Math.sqrt(aMax / k)) : car.vMax;
  }

  const v = new Float64Array(n);
  // forward pass (acceleration-limited)
  v[0] = Math.min(vLim[0], opts.vEntry ?? car.vMax);
  for (let i = 0; i < n - 1; i++) {
    const ds = path[i + 1].s - path[i].s;
    const aLat = v[i] * v[i] * path[i].kappa;
    const grip = Math.sqrt(Math.max(0, aMax * aMax - aLat * aLat));
    const a = Math.min(grip, engineAccel(car, v[i]));
    v[i + 1] = Math.min(vLim[i + 1], Math.sqrt(v[i] * v[i] + 2 * a * ds));
  }
  // backward pass (braking-limited)
  if (!opts.vExitFree) {
    // nothing: the last point keeps whatever forward gave it
  }
  for (let i = n - 2; i >= 0; i--) {
    const ds = path[i + 1].s - path[i].s;
    const aLat = v[i + 1] * v[i + 1] * path[i + 1].kappa;
    const grip = Math.sqrt(Math.max(0, aMax * aMax - aLat * aLat));
    const vBrake = Math.sqrt(v[i + 1] * v[i + 1] + 2 * grip * ds);
    if (vBrake < v[i]) v[i] = vBrake;
  }

  const points: ProfilePoint[] = [];
  let t = 0;
  let minSpeed = Infinity, minSpeedS = 0;
  for (let i = 0; i < n; i++) {
    const next = Math.min(i + 1, n - 1);
    const ds = path[next].s - path[i].s || 1e-6;
    const aLong = i < n - 1 ? (v[next] * v[next] - v[i] * v[i]) / (2 * ds) : 0;
    const aLat = v[i] * v[i] * path[i].kappa;
    const eng = engineAccel(car, v[i]) || 1;
    const throttle = aLong > 0 ? Math.min(1, aLong / eng) : 0;
    const brake = aLong < 0 ? Math.min(1, -aLong / aMax) : 0;
    points.push({ s: path[i].s, v: v[i], t, aLong, aLat, throttle, brake, vLim: vLim[i] });
    if (v[i] < minSpeed) { minSpeed = v[i]; minSpeedS = path[i].s; }
    if (i < n - 1) t += ds / ((v[i] + v[next]) / 2);
  }

  let brakingPointS: number | null = null;
  for (const p of points) if (p.brake > 0.05) { brakingPointS = p.s; break; }
  let fullThrottleS: number | null = null;
  for (const p of points) if (p.s >= minSpeedS && p.throttle > 0.95) { fullThrottleS = p.s; break; }

  return {
    points,
    totalTime: t,
    minSpeed,
    minSpeedS,
    exitSpeed: v[n - 1],
    brakingPointS,
    fullThrottleS,
  };
}

/** Interpolate the profile at a given time: returns index (fractional) into points. */
export function indexAtTime(profile: SpeedProfile, time: number): number {
  const pts = profile.points;
  if (time <= 0) return 0;
  if (time >= profile.totalTime) return pts.length - 1;
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].t <= time) lo = mid; else hi = mid;
  }
  const span = pts[hi].t - pts[lo].t || 1e-6;
  return lo + (time - pts[lo].t) / span;
}

export const ms2kmh = (v: number) => v * 3.6;
