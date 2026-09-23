"use client";

import { useMemo, useRef } from "react";
import type { AnimStore } from "@/lib/animStore";
import type { Lap, TrackData } from "@/lib/track";
import { indexAtTime } from "@/lib/physics/speedProfile";
import type { Corner } from "@/content/nordschleife-corners";

const W = 1000, H = 230, P = { l: 44, r: 16, t: 16, b: 22 };
const SPEED_H = 120, GAP = 26, ELEV_H = H - P.t - P.b - SPEED_H - GAP;

/**
 * Whole-lap speed trace over the elevation profile, with every named corner
 * ticked.  Click anywhere to seek the car to that point of the lap.
 */
export function LapChart({
  track, lap, store, corners, selected, onSeek,
}: { track: TrackData; lap: Lap; store: AnimStore; corners: Corner[]; selected: Corner | null; onSeek: (s: number) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const L = track.length;
  const X = (s: number) => P.l + (s / L) * (W - P.l - P.r);
  const YS = (v: number) => P.t + SPEED_H - (v / (lap.vMax * 3.6)) * SPEED_H;
  const hMin = Math.min(...track.points.map((p) => p.h)), hMax = Math.max(...track.points.map((p) => p.h));
  const YE = (h: number) => P.t + SPEED_H + GAP + ELEV_H - ((h - hMin) / (hMax - hMin)) * ELEV_H;

  const { speedD, elevD } = useMemo(() => {
    const step = Math.max(1, Math.floor(track.points.length / 900));
    let sd = "", ed = "";
    for (let i = 0; i < track.points.length; i += step) {
      const p = track.points[i], v = lap.profile.points[i].v * 3.6;
      sd += `${sd ? "L" : "M"}${X(p.s).toFixed(1)},${YS(v).toFixed(1)}`;
      ed += `${ed ? "L" : "M"}${X(p.s).toFixed(1)},${YE(p.h).toFixed(1)}`;
    }
    const last = track.points[track.points.length - 1];
    ed += ` L${X(last.s).toFixed(1)},${YE(hMin).toFixed(1)} L${X(0).toFixed(1)},${YE(hMin).toFixed(1)} Z`;
    return { speedD: sd, elevD: ed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, lap]);

  const seek = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const s = ((x - P.l) / (W - P.l - P.r)) * L;
    if (s >= 0 && s <= L) onSeek(s);
  };

  return (
    <div className="w-full overflow-x-auto">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[640px] cursor-crosshair select-none" onClick={seek} role="img" aria-label="Lap speed and elevation profile">
        {/* speed axis */}
        {[100, 200, 300].filter((v) => v < lap.vMax * 3.6).map((v) => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={YS(v)} y2={YS(v)} stroke="rgba(255,255,255,0.07)" />
            <text x={P.l - 6} y={YS(v) + 3.5} textAnchor="end" fontSize={10} fill="#5f6772" fontFamily="var(--font-mono)">{v}</text>
          </g>
        ))}
        <text x={P.l - 6} y={P.t + 4} textAnchor="end" fontSize={9} fill="#4cc9f0" fontFamily="var(--font-mono)">km/h</text>
        <text x={P.l - 6} y={P.t + SPEED_H + GAP + 10} textAnchor="end" fontSize={9} fill="#9aa1ab" fontFamily="var(--font-mono)">elev</text>
        <text x={P.l - 6} y={YE(hMin) + 3} textAnchor="end" fontSize={9} fill="#5f6772" fontFamily="var(--font-mono)">{Math.round(hMax - hMin)} m</text>

        {/* corner ticks */}
        {corners.map((c) => {
          const active = selected?.name === c.name;
          return (
            <g key={c.name}>
              <line x1={X(c.s)} x2={X(c.s)} y1={P.t} y2={H - P.b} stroke={active ? "#ff5a1f" : "rgba(255,255,255,0.09)"} strokeWidth={active ? 1.5 : 1} />
              {active && (
                <text x={X(c.s) + 4} y={P.t + 10} fontSize={10} fill="#ff5a1f" fontFamily="var(--font-mono)">{c.name}</text>
              )}
            </g>
          );
        })}

        <path d={elevD} fill="rgba(154,161,171,0.18)" stroke="#9aa1ab" strokeWidth={1} />
        <path d={speedD} fill="none" stroke="#4cc9f0" strokeWidth={1.6} />

        {[0, 5, 10, 15, 20].map((km) => (
          <text key={km} x={X(km * 1000)} y={H - 6} textAnchor="middle" fontSize={10} fill="#5f6772" fontFamily="var(--font-mono)">{km} km</text>
        ))}

        <Playhead lap={lap} track={track} store={store} X={X} YS={YS} />
      </svg>
    </div>
  );
}

function Playhead({ lap, track, store, X, YS }: { lap: Lap; track: TrackData; store: AnimStore; X: (s: number) => number; YS: (v: number) => number }) {
  const { t } = store.use();
  const i = Math.min(track.points.length - 1, Math.round(indexAtTime(lap.profile, t)));
  const p = lap.profile.points[i];
  const x = X(p.s);
  return (
    <g>
      <line x1={x} x2={x} y1={P.t} y2={H - P.b} stroke="rgba(255,255,255,0.5)" strokeDasharray="3 3" />
      <circle cx={x} cy={YS(p.v * 3.6)} r={4.5} fill="#ff5a1f" stroke="#0a0c0f" strokeWidth={1.5} />
      <text x={x + 7} y={YS(p.v * 3.6) - 7} fontSize={11} fill="#eceef1" fontFamily="var(--font-mono)">{Math.round(p.v * 3.6)} km/h</text>
    </g>
  );
}
