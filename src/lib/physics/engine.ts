/**
 * Slider-crank kinematics and a simple torque model for the Engine Lab.
 * All angles in radians unless the name says deg.
 */

export const ENGINE = {
  cylinders: 4,
  /** crank radius (half the stroke), m */
  crankRadius: 0.045,
  /** connecting rod length, m */
  rodLength: 0.15,
  /** bore, m */
  bore: 0.086,
  /** cylinder spacing along the crank, m */
  pitch: 0.2,
  /** firing order 1-3-4-2 expressed as the cycle offset (deg) of each cylinder */
  cycleOffsetDeg: [0, 180, 540, 360], // cyl 1 fires first, then 3, 4, 2 — each 180° of crank later
  // (crank throws for an inline-4 are 0/180/180/0 — cylinders 1&4 move together, 2&3 together)
  redline: 8000,
};

export type Stroke = "intake" | "compression" | "power" | "exhaust";

export const STROKE_INFO: Record<Stroke, { label: string; color: string; what: string }> = {
  intake: { label: "Intake", color: "#4cc9f0", what: "Intake valve open, piston falls and draws in the air–fuel mixture." },
  compression: { label: "Compression", color: "#8b93ff", what: "Both valves shut, piston rises and squeezes the charge to ~10× smaller." },
  power: { label: "Power", color: "#ff5a1f", what: "Spark just before the top. Burning gas pushes the piston down — the only stroke that makes torque." },
  exhaust: { label: "Exhaust", color: "#9aa1ab", what: "Exhaust valve open, piston rises and pushes the burnt gas out." },
};

/** Where a cylinder is in its 720° cycle, given the crank angle. */
export function cycleAngleDeg(crankDeg: number, cyl: number) {
  return (((crankDeg + ENGINE.cycleOffsetDeg[cyl]) % 720) + 720) % 720;
}

export function strokeOf(cycleDeg: number): Stroke {
  if (cycleDeg < 180) return "intake";
  if (cycleDeg < 360) return "compression";
  if (cycleDeg < 540) return "power";
  return "exhaust";
}

/**
 * Piston pin height above the crank centre for a crank angle measured from
 * top dead centre: x = r cos θ + sqrt(l² − r² sin² θ).
 */
export function pistonHeight(cycleDeg: number) {
  const th = (cycleDeg * Math.PI) / 180;
  const r = ENGINE.crankRadius, l = ENGINE.rodLength;
  const s = r * Math.sin(th);
  return r * Math.cos(th) + Math.sqrt(l * l - s * s);
}

/** Connecting-rod tilt (rad) from vertical. */
export function rodAngle(cycleDeg: number) {
  const th = (cycleDeg * Math.PI) / 180;
  return Math.asin((ENGINE.crankRadius * Math.sin(th)) / ENGINE.rodLength);
}

/** Valve lift 0..1 — intake during the intake stroke, exhaust during the exhaust stroke, with a little overlap. */
export function valveLift(cycleDeg: number, valve: "intake" | "exhaust") {
  const start = valve === "intake" ? -15 : 525;
  const end = valve === "intake" ? 195 : 735;
  const d = ((cycleDeg - start + 720) % 720);
  const span = end - start;
  if (d > span) return 0;
  return Math.sin((d / span) * Math.PI);
}

/** A plausible 2.0 L naturally-aspirated torque curve (N·m) vs rpm. */
export function torqueAt(rpm: number) {
  const x = rpm / 1000;
  // rises, plateaus around 4.5–6k, falls off at redline
  const base = 120 + 95 * Math.exp(-Math.pow((x - 5.2) / 2.2, 2));
  const dropoff = x > 6.8 ? Math.max(0.55, 1 - (x - 6.8) * 0.3) : 1;
  return Math.max(0, base * dropoff);
}

/** Power in kW = torque × angular speed. */
export function powerAt(rpm: number) {
  return (torqueAt(rpm) * rpm * 2 * Math.PI) / 60 / 1000;
}
