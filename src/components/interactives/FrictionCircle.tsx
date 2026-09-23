"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Stat } from "@/components/ui/controls";

/**
 * The friction circle.  A tyre has one budget of grip (radius = μ·g).
 * Braking/accelerating spends it vertically, cornering spends it
 * horizontally, and the total demand must stay inside the circle.
 *
 * Drag the point, or play the two scripted laps: "brake then turn" leaves
 * grip on the table between the two phases; "trail braking" rides the edge
 * of the circle the whole way round.
 */

type Pt = { x: number; y: number }; // x = lateral (+ right), y = longitudinal (+ accelerate), in g

const R = 140, CX = 180, CY = 180;
const MU = 1.4; // GT3-ish

const SCRIPTS: Record<string, { name: string; note: string; path: (t: number) => Pt }> = {
  trail: {
    name: "Trail braking",
    note: "Brake fully, then hand grip from the brakes to the tyres' cornering as you turn in: the point slides around the edge of the circle. Every bit of grip is used the whole time.",
    path: (t) => {
      // straight-line braking (0–0.25), arc from bottom to right (0.25–0.6), arc from right to top (0.6–1)
      if (t < 0.25) return { x: 0, y: -MU * Math.min(1, t / 0.08) };
      if (t < 0.6) {
        const a = ((t - 0.25) / 0.35) * (Math.PI / 2);
        return { x: MU * Math.sin(a), y: -MU * Math.cos(a) };
      }
      const a = ((t - 0.6) / 0.4) * (Math.PI / 2);
      return { x: MU * Math.cos(a), y: MU * Math.sin(a) };
    },
  },
  beginner: {
    name: "Brake, then turn",
    note: "The instinctive way: finish all braking in a straight line, then turn. Between the two phases the demand falls back through the middle — grip you paid for with entry speed and never used.",
    path: (t) => {
      if (t < 0.25) return { x: 0, y: -MU * Math.min(1, t / 0.08) };
      if (t < 0.4) return { x: 0, y: -MU * (1 - (t - 0.25) / 0.15) };
      if (t < 0.55) return { x: MU * ((t - 0.4) / 0.15) * 0.9, y: 0 };
      if (t < 0.75) return { x: MU * 0.9, y: 0 };
      const a = ((t - 0.75) / 0.25) * (Math.PI / 2);
      return { x: MU * 0.9 * Math.cos(a), y: MU * Math.sin(a) * 0.9 };
    },
  },
};

export function FrictionCircle() {
  const [pt, setPt] = useState<Pt>({ x: 0.6, y: -1.1 });
  const [script, setScript] = useState<string | null>(null);
  const [trail, setTrail] = useState<Pt[]>([]);
  const dragging = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  // scripted playback
  useEffect(() => {
    if (!script) return;
    let raf = 0;
    const start = performance.now();
    const dur = 5000;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const p = SCRIPTS[script].path(t);
      setPt(p);
      setTrail((tr) => [...tr.slice(-400), p]);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setScript(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [script]);

  const mag = Math.hypot(pt.x, pt.y);
  const over = mag > MU + 1e-6;
  const shown = over ? { x: (pt.x / mag) * MU, y: (pt.y / mag) * MU } : pt;
  const used = Math.min(1, mag / MU);

  const toSvg = (p: Pt) => ({ x: CX + (p.x / MU) * R, y: CY - (p.y / MU) * R });
  const fromSvg = (x: number, y: number): Pt => ({ x: ((x - CX) / R) * MU, y: (-(y - CY) / R) * MU });

  const onPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 360;
    const sy = ((e.clientY - rect.top) / rect.height) * 360;
    setPt(fromSvg(sx, sy));
  };

  const sp = toSvg(shown);
  const trailD = useMemo(() => trail.map((p, i) => { const s = toSvg(p); return `${i ? "L" : "M"}${s.x.toFixed(1)},${s.y.toFixed(1)}`; }).join(" "), [trail]);

  const braking = Math.max(0, -pt.y) / MU, accel = Math.max(0, pt.y) / MU, lateral = Math.abs(pt.x) / MU;

  return (
    <div className="@container">
      <div className="grid gap-4 @2xl:grid-cols-[360px_1fr] items-start">
        <svg
          ref={svgRef}
          viewBox="0 0 360 360"
          className="w-full max-w-[360px] mx-auto touch-none select-none cursor-crosshair rounded-xl bg-bg-elev border border-line"
          onPointerDown={(e) => { dragging.current = true; setScript(null); setTrail([]); (e.target as Element).setPointerCapture?.(e.pointerId); onPointer(e); }}
          onPointerMove={onPointer}
          onPointerUp={() => (dragging.current = false)}
          onPointerLeave={() => (dragging.current = false)}
          role="img"
          aria-label="Friction circle: drag the grip demand"
        >
          {/* grid rings */}
          {[0.25, 0.5, 0.75].map((f) => (
            <circle key={f} cx={CX} cy={CY} r={R * f} fill="none" stroke="rgba(255,255,255,0.06)" />
          ))}
          <line x1={CX - R - 12} x2={CX + R + 12} y1={CY} y2={CY} stroke="rgba(255,255,255,0.12)" />
          <line x1={CX} x2={CX} y1={CY - R - 12} y2={CY + R + 12} stroke="rgba(255,255,255,0.12)" />
          {/* the limit */}
          <circle cx={CX} cy={CY} r={R} fill="rgba(76,201,240,0.05)" stroke={over ? "#ff3b5c" : "#4cc9f0"} strokeWidth={over ? 3 : 2} />
          {/* labels */}
          <text x={CX} y={CY - R - 18} textAnchor="middle" fontSize={10} fill="#3ddc84" fontFamily="var(--font-mono)">ACCELERATE</text>
          <text x={CX} y={CY + R + 26} textAnchor="middle" fontSize={10} fill="#ff3b5c" fontFamily="var(--font-mono)">BRAKE</text>
          <text x={CX - R - 10} y={CY - 6} textAnchor="middle" fontSize={10} fill="#f6c945" fontFamily="var(--font-mono)" transform={`rotate(-90 ${CX - R - 10} ${CY - 6})`}>TURN LEFT</text>
          <text x={CX + R + 14} y={CY - 6} textAnchor="middle" fontSize={10} fill="#f6c945" fontFamily="var(--font-mono)" transform={`rotate(90 ${CX + R + 14} ${CY - 6})`}>TURN RIGHT</text>
          <text x={CX + 4} y={CY - R * 0.5 - 4} fontSize={9} fill="#5f6772" fontFamily="var(--font-mono)">0.7 g</text>
          <text x={CX + 4} y={CY - R - 4} fontSize={9} fill="#5f6772" fontFamily="var(--font-mono)">{MU.toFixed(1)} g</text>

          {/* trail of a scripted lap */}
          {trailD && <path d={trailD} fill="none" stroke="#ff5a1f" strokeWidth={2} opacity={0.7} strokeLinecap="round" />}

          {/* components */}
          <line x1={CX} y1={CY} x2={sp.x} y2={CY} stroke="#f6c945" strokeWidth={2} strokeDasharray="4 3" />
          <line x1={sp.x} y1={CY} x2={sp.x} y2={sp.y} stroke={pt.y >= 0 ? "#3ddc84" : "#ff3b5c"} strokeWidth={2} strokeDasharray="4 3" />
          {/* demand vector */}
          <line x1={CX} y1={CY} x2={sp.x} y2={sp.y} stroke="#eceef1" strokeWidth={2.5} />
          <circle cx={sp.x} cy={sp.y} r={9} fill={over ? "#ff3b5c" : "#ff5a1f"} stroke="#0a0c0f" strokeWidth={2} />
          {/* little car at the centre, top view */}
          <g transform={`translate(${CX} ${CY})`} opacity={0.9}>
            <rect x={-7} y={-13} width={14} height={26} rx={4} fill="#eceef1" />
            <rect x={-5} y={-8} width={10} height={7} rx={1} fill="#0a0c0f" />
          </g>
          {over && (
            <text x={CX} y={CY + R * 0.55} textAnchor="middle" fontSize={12} fill="#ff3b5c" fontFamily="var(--font-mono)">SLIDING — over the limit</text>
          )}
        </svg>

        <div className="space-y-4">
          <div className="grid grid-cols-2 @lg:grid-cols-4 gap-2">
            <Stat label="Grip" value={`${Math.round(used * 100)}%`} tone={over ? "brake" : used > 0.95 ? "throttle" : "default"} sub={over ? "asking for more than the tyre has" : used > 0.95 ? "on the limit" : "grip left unused"} />
            <Stat label="Brake" value={`${Math.round(braking * 100)}%`} tone="brake" />
            <Stat label="Throttle" value={`${Math.round(accel * 100)}%`} tone="throttle" />
            <Stat label="Turn" value={`${Math.round(lateral * 100)}%`} tone="steer" />
          </div>

          <div className="panel p-4 space-y-3">
            <div className="eyebrow">Play a corner entry</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SCRIPTS).map(([k, s]) => (
                <Button key={k} variant={script === k ? "primary" : "ghost"} onClick={() => { setTrail([]); setScript(k); }}>
                  ▶ {s.name}
                </Button>
              ))}
            </div>
            <p className="text-sm text-fg-muted leading-relaxed">
              {script ? SCRIPTS[script].note : "Or drag the orange point yourself. Notice that with 100% braking there is nothing left for turning — and the moment you add steering, the brake must come off by the same amount."}
            </p>
          </div>

          <div className="text-xs text-fg-faint leading-relaxed">
            The circle is really an ellipse (tyres usually brake a little harder than they corner) and it grows with
            downforce and vertical load — which is why the next lesson is about weight transfer.
          </div>
        </div>
      </div>
    </div>
  );
}

