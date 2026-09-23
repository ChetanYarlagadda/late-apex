"use client";

import { useMemo, useState } from "react";
import { createAnimStore } from "@/lib/animStore";
import { Button, Slider, Stat } from "@/components/ui/controls";
import { ENGINE, STROKE_INFO, cycleAngleDeg, powerAt, strokeOf, torqueAt, type Stroke } from "@/lib/physics/engine";
import { EngineScene } from "./EngineScene";

export function EngineLabInner() {
  const store = useMemo(() => createAnimStore({ t: 0, playing: true, rate: 2500 }), []);
  const rpm = store.useField("rate");
  const playing = store.useField("playing");
  const [labels, setLabels] = useState(true);

  const torque = torqueAt(rpm), power = powerAt(rpm);
  const peakT = useMemo(() => argmax(torqueAt), []);
  const peakP = useMemo(() => argmax(powerAt), []);

  return (
    <div className="@container">
      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="rounded-xl overflow-hidden border border-line bg-black aspect-[16/9] min-h-[320px] relative">
          <EngineScene store={store} labels={labels} />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            {(Object.keys(STROKE_INFO) as Stroke[]).map((k) => (
              <span key={k} className="px-2 py-0.5 rounded text-[11px] font-mono border bg-black/60" style={{ color: STROKE_INFO[k].color, borderColor: STROKE_INFO[k].color + "55" }}>
                {STROKE_INFO[k].label}
              </span>
            ))}
          </div>
          <div className="absolute left-3 bottom-3 flex items-center gap-2 flex-wrap">
            <Button variant="ghost" onClick={() => store.set({ playing: !playing })}>{playing ? "Pause" : "Play"}</Button>
            <Button variant="ghost" onClick={() => setLabels((v) => !v)}>{labels ? "Hide labels" : "Show labels"}</Button>
            <span className="eyebrow bg-black/50 px-2 py-1 rounded">slowed 40×</span>
          </div>
          <CrankReadout store={store} />
        </div>

        <div className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-1 @4xl:content-start">
          <div className="panel p-4 space-y-4">
            <Slider label="Engine speed" value={rpm} min={600} max={ENGINE.redline} step={50} unit=" rpm" onChange={(v) => store.set({ rate: v })} hint="Idle is ~800 rpm; this engine's redline is 8,000." />
            <ScrubSlider store={store} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Torque" value={Math.round(torque)} unit="N·m" tone="steer" sub={`peak ${Math.round(torqueAt(peakT))} @ ${peakT} rpm`} />
            <Stat label="Power" value={Math.round(power)} unit="kW" tone="accent" sub={`peak ${Math.round(powerAt(peakP))} @ ${peakP} rpm`} />
            <Stat label="Firing order" value="1-3-4-2" sub="one power stroke every 180°" />
            <Stat label="Cycle" value="720°" sub="two crank turns per cylinder" />
          </div>
        </div>

        <div className="@4xl:col-span-2 panel p-3">
          <div className="flex items-center justify-between px-1 mb-1 flex-wrap gap-2">
            <span className="eyebrow">Torque and power vs rpm</span>
            <span className="text-xs text-fg-faint">Power = torque × rotational speed, so it keeps rising after torque has peaked.</span>
          </div>
          <TorqueChart rpm={rpm} />
        </div>
      </div>
    </div>
  );
}

function argmax(f: (rpm: number) => number) {
  let best = 0, bestV = -1;
  for (let r = 600; r <= ENGINE.redline; r += 50) { const v = f(r); if (v > bestV) { bestV = v; best = r; } }
  return best;
}

function CrankReadout({ store }: { store: ReturnType<typeof createAnimStore> }) {
  const { t } = store.use();
  return (
    <div className="absolute right-3 top-3 flex flex-col gap-1 items-end">
      <div className="px-2 py-1 rounded bg-black/60 border border-white/10 font-mono text-[11px] text-fg-muted">
        crank {Math.round(t % 360)}° · cycle {Math.round(t)}°
      </div>
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => {
          const st = strokeOf(cycleAngleDeg(t, i));
          return (
            <span key={i} className="w-6 h-6 grid place-items-center rounded text-[10px] font-mono border bg-black/60" style={{ color: STROKE_INFO[st].color, borderColor: STROKE_INFO[st].color + "66" }}>
              {i + 1}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function ScrubSlider({ store }: { store: ReturnType<typeof createAnimStore> }) {
  const { t, playing } = store.use();
  return (
    <Slider
      label={playing ? "Crank angle (pause to scrub)" : "Crank angle"}
      value={Math.round(t)}
      min={0}
      max={719}
      step={1}
      unit="°"
      onChange={(v) => store.set({ t: v, playing: false })}
      hint="Cylinder 1: 0–180 intake · 180–360 compression · 360–540 power · 540–720 exhaust"
    />
  );
}

function TorqueChart({ rpm }: { rpm: number }) {
  const W = 720, H = 200, P = { l: 44, r: 44, t: 14, b: 26 };
  const rpms = useMemo(() => { const a: number[] = []; for (let r = 600; r <= ENGINE.redline; r += 100) a.push(r); return a; }, []);
  const tMax = 270, pMax = 216;
  const X = (r: number) => P.l + ((r - 600) / (ENGINE.redline - 600)) * (W - P.l - P.r);
  const YT = (v: number) => P.t + (1 - v / tMax) * (H - P.t - P.b);
  const YP = (v: number) => P.t + (1 - v / pMax) * (H - P.t - P.b);
  const dT = rpms.map((r, i) => `${i ? "L" : "M"}${X(r).toFixed(1)},${YT(torqueAt(r)).toFixed(1)}`).join(" ");
  const dP = rpms.map((r, i) => `${i ? "L" : "M"}${X(r).toFixed(1)},${YP(powerAt(r)).toFixed(1)}`).join(" ");
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto min-w-[520px]" role="img" aria-label="Torque and power curves">
        {[0, 50, 100, 150, 200, 250].map((v) => (
          <g key={v}>
            <line x1={P.l} x2={W - P.r} y1={YT(v)} y2={YT(v)} stroke="rgba(255,255,255,0.07)" />
            <text x={P.l - 6} y={YT(v) + 3.5} textAnchor="end" fontSize={10} fill="#f6c945" fontFamily="var(--font-mono)">{v}</text>
            <text x={W - P.r + 6} y={YP((v / tMax) * pMax) + 3.5} fontSize={10} fill="#ff5a1f" fontFamily="var(--font-mono)">{Math.round((v / tMax) * pMax)}</text>
          </g>
        ))}
        <text x={P.l - 6} y={P.t - 3} textAnchor="end" fontSize={9} fill="#f6c945" fontFamily="var(--font-mono)">N·m</text>
        <text x={W - P.r + 6} y={P.t - 3} fontSize={9} fill="#ff5a1f" fontFamily="var(--font-mono)">kW</text>
        {[1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000].map((r) => (
          <text key={r} x={X(r)} y={H - 8} textAnchor="middle" fontSize={10} fill="#5f6772" fontFamily="var(--font-mono)">{r / 1000}k</text>
        ))}
        <path d={dT} fill="none" stroke="#f6c945" strokeWidth={2.2} />
        <path d={dP} fill="none" stroke="#ff5a1f" strokeWidth={2.2} />
        <line x1={X(rpm)} x2={X(rpm)} y1={P.t} y2={H - P.b} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />
        <circle cx={X(rpm)} cy={YT(torqueAt(rpm))} r={4.5} fill="#f6c945" stroke="#0a0c0f" strokeWidth={1.5} />
        <circle cx={X(rpm)} cy={YP(powerAt(rpm))} r={4.5} fill="#ff5a1f" stroke="#0a0c0f" strokeWidth={1.5} />
        <text x={X(rpm) + 8} y={P.t + 12} fontSize={11} fill="#eceef1" fontFamily="var(--font-mono)">{rpm} rpm</text>
      </svg>
    </div>
  );
}
