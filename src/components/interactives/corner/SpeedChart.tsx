"use client";

import { useMemo } from "react";
import type { SceneLine } from "./CornerScene";
import type { AnimStore } from "@/lib/animStore";
import { indexAtTime } from "@/lib/physics/speedProfile";
import type { CornerGeometry } from "@/lib/physics/corner";

const W = 720, H = 220, PAD = { l: 44, r: 12, t: 14, b: 26 };
const PEDAL_H = 34;

/**
 * Speed vs distance for every line, throttle/brake for the hero line, and a
 * playhead that follows the 3D cars.  Pure SVG: no chart library, so the
 * lesson can annotate exactly the features it talks about.
 */
export function SpeedChart({ lines, store, g }: { lines: SceneLine[]; store: AnimStore; g: CornerGeometry }) {
  const hero = lines.find((l) => l.hero) ?? lines[0];
  const sMax = Math.max(...lines.map((l) => l.result.samples[l.result.samples.length - 1].s));
  const vMax = Math.max(...lines.flatMap((l) => l.result.profile.points.map((p) => p.v))) * 3.6 * 1.05;

  const innerW = W - PAD.l - PAD.r, innerH = H - PAD.t - PAD.b - PEDAL_H - 8;
  const X = (s: number) => PAD.l + (s / sMax) * innerW;
  const Y = (kmh: number) => PAD.t + innerH - (kmh / vMax) * innerH;

  const paths = useMemo(
    () =>
      lines.map((l) => ({
        id: l.id,
        color: l.color,
        hero: l.hero,
        d: l.result.profile.points.map((p, i) => `${i ? "L" : "M"}${X(p.s).toFixed(1)},${Y(p.v * 3.6).toFixed(1)}`).join(" "),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lines, sMax, vMax],
  );

  const pedals = useMemo(() => {
    const pts = hero.result.profile.points;
    const y0 = PAD.t + innerH + 8;
    const seg = (key: "throttle" | "brake") =>
      pts.map((p, i) => `${i ? "L" : "M"}${X(p.s).toFixed(1)},${(y0 + PEDAL_H - p[key] * PEDAL_H).toFixed(1)}`).join(" ") +
      ` L${X(pts[pts.length - 1].s).toFixed(1)},${y0 + PEDAL_H} L${X(pts[0].s).toFixed(1)},${y0 + PEDAL_H} Z`;
    return { y0, throttle: seg("throttle"), brake: seg("brake") };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hero, sMax]);

  // the corner itself (on the centreline) — shaded so you can see braking happens before it
  const cornerStart = g.entry, cornerEnd = g.entry + g.radius * g.angle;
  const yTicks = niceTicks(0, vMax, 4);

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[520px] select-none" role="img" aria-label="Speed, throttle and brake versus distance">
        <rect x={X(cornerStart)} y={PAD.t} width={X(cornerEnd) - X(cornerStart)} height={innerH + PEDAL_H + 8} fill="rgba(255,90,31,0.07)" />
        <text x={(X(cornerStart) + X(cornerEnd)) / 2} y={PAD.t + 11} textAnchor="middle" fontSize={10} fill="#ff5a1f" fontFamily="var(--font-mono)">CORNER</text>

        {yTicks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,0.07)" />
            <text x={PAD.l - 6} y={Y(v) + 3.5} textAnchor="end" fontSize={10} fill="#5f6772" fontFamily="var(--font-mono)">{v}</text>
          </g>
        ))}
        <text x={PAD.l - 6} y={PAD.t - 3} textAnchor="end" fontSize={9} fill="#5f6772" fontFamily="var(--font-mono)">km/h</text>

        {paths.filter((p) => !p.hero).map((p) => (
          <path key={p.id} d={p.d} fill="none" stroke={p.color} strokeWidth={1.6} opacity={0.75} strokeLinejoin="round" />
        ))}
        {paths.filter((p) => p.hero).map((p) => (
          <path key={p.id} d={p.d} fill="none" stroke={p.color} strokeWidth={2.4} strokeLinejoin="round" />
        ))}

        <path d={pedals.throttle} fill="#3ddc84" opacity={0.55} />
        <path d={pedals.brake} fill="#ff3b5c" opacity={0.65} />
        <text x={PAD.l - 6} y={pedals.y0 + PEDAL_H - 2} textAnchor="end" fontSize={9} fill="#5f6772" fontFamily="var(--font-mono)">pedals</text>

        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text key={f} x={X(sMax * f)} y={H - 8} textAnchor={f === 0 ? "start" : f === 1 ? "end" : "middle"} fontSize={10} fill="#5f6772" fontFamily="var(--font-mono)">
            {Math.round(sMax * f)} m
          </text>
        ))}

        <Playhead lines={lines} store={store} X={X} Y={Y} top={PAD.t} bottom={pedals.y0 + PEDAL_H} />
      </svg>
    </div>
  );
}

function Playhead({
  lines, store, X, Y, top, bottom,
}: { lines: SceneLine[]; store: AnimStore; X: (s: number) => number; Y: (v: number) => number; top: number; bottom: number }) {
  const { t } = store.use();
  return (
    <g>
      {lines.map((l) => {
        const fi = indexAtTime(l.result.profile, t);
        const p = l.result.profile.points[Math.min(l.result.profile.points.length - 1, Math.round(fi))];
        const x = X(p.s), y = Y(p.v * 3.6);
        return (
          <g key={l.id}>
            {l.hero && <line x1={x} x2={x} y1={top} y2={bottom} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />}
            <circle cx={x} cy={y} r={l.hero ? 4.5 : 3.5} fill={l.color} stroke="#0a0c0f" strokeWidth={1.5} />
            {l.hero && (
              <text x={x + 8} y={y - 8} fontSize={11} fill="#eceef1" fontFamily="var(--font-mono)">
                {Math.round(p.v * 3.6)} km/h
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function niceTicks(min: number, max: number, count: number) {
  const span = max - min;
  const rough = span / count;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= rough) ?? pow;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) out.push(Math.round(v));
  return out;
}
