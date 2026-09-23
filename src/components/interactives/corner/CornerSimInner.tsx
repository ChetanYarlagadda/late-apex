"use client";

import { useEffect, useMemo, useState } from "react";
import { createAnimStore } from "@/lib/animStore";
import { Slider, Stat, Toggle, Button } from "@/components/ui/controls";
import {
  bestLineForApex,
  bestLineOverall,
  buildCorner,
  evaluateChain,
  offsetLineChain,
  type CornerSpec,
} from "@/lib/physics/corner";
import { CARS } from "@/lib/physics/speedProfile";
import { CornerScene, type CameraMode, type SceneLine } from "./CornerScene";
import { SpeedChart } from "./SpeedChart";

export type CornerSimPreset = "lines" | "apex" | "lab";

const ENTRY_SPEED: Record<string, number> = { road: 42, gt3: 52, formula: 58 };
const COLORS = { hero: "#ff5a1f", ghost: "#8b93ff", inside: "#f6c945", middle: "#9aa1ab" };

export function CornerSimInner({ preset = "apex" }: { preset?: CornerSimPreset }) {
  const [carKey, setCarKey] = useState<keyof typeof CARS>("gt3");
  const [apex, setApex] = useState(0.7);
  const [angleDeg, setAngleDeg] = useState(90);
  const [radius, setRadius] = useState(40);
  const [width, setWidth] = useState(12);
  const [exit, setExit] = useState(preset === "lines" ? 220 : 260);
  const [heroId, setHeroId] = useState("racing");
  const [showGhost, setShowGhost] = useState(true);
  const [camera, setCamera] = useState<CameraMode>("orbit");
  const store = useMemo(() => createAnimStore({ t: 0, playing: true, rate: 1 }), []);
  const playing = store.useField("playing");
  const rate = store.useField("rate");

  const car = CARS[carKey];
  const vEntry = ENTRY_SPEED[carKey];

  const spec: CornerSpec = useMemo(
    () => ({ radius, angle: (angleDeg * Math.PI) / 180, width, entry: 170, exit }),
    [radius, angleDeg, width, exit],
  );
  const g = useMemo(() => buildCorner(spec), [spec]);

  // --- the lines for each preset ------------------------------------------
  const geometric = useMemo(() => bestLineForApex(g, car, 0.5, vEntry), [g, car, vEntry]);
  const chosen = useMemo(() => bestLineForApex(g, car, apex, vEntry), [g, car, apex, vEntry]);
  const fastest = useMemo(() => (preset === "lines" ? bestLineOverall(g, car, vEntry) : null), [g, car, vEntry, preset]);
  const middle = useMemo(() => (preset === "lines" ? evaluateChain(g, offsetLineChain(g, 0), car, vEntry) : null), [g, car, vEntry, preset]);
  const inside = useMemo(() => (preset === "lines" ? evaluateChain(g, offsetLineChain(g, g.width / 2 - 1.2), car, vEntry) : null), [g, car, vEntry, preset]);

  const lines: SceneLine[] = useMemo(() => {
    if (preset === "lines" && fastest && middle && inside) {
      const all: SceneLine[] = [
        { id: "inside", label: "Hug the inside", color: COLORS.inside, result: inside },
        { id: "middle", label: "Middle of the road", color: COLORS.middle, result: middle },
        { id: "racing", label: "Racing line", color: COLORS.hero, result: fastest },
      ];
      return all.map((l) => ({ ...l, hero: l.id === heroId, color: l.id === heroId ? COLORS.hero : l.id === "racing" ? "#ff9d73" : l.color }));
    }
    const out: SceneLine[] = [{ id: "chosen", label: "Your apex", color: COLORS.hero, result: chosen, hero: true }];
    if (showGhost) out.push({ id: "geo", label: "Geometric apex (ghost)", color: COLORS.ghost, result: geometric });
    return out;
  }, [preset, fastest, middle, inside, chosen, geometric, heroId, showGhost]);

  const hero = lines.find((l) => l.hero) ?? lines[0];
  const vMaxAll = Math.max(...lines.flatMap((l) => l.result.profile.points.map((p) => p.v)));

  // restart the clock whenever the lines change so the race starts together
  useEffect(() => { store.set({ t: 0 }); }, [lines, store]);

  const apexLabel = (a: number) => (a < 0.4 ? "early" : a < 0.6 ? "geometric" : "late");

  return (
    <div className="@container">
    <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_280px]">
      {/* 3D view */}
      <div className="rounded-xl overflow-hidden border border-line bg-black aspect-[16/10] min-h-[320px] relative">
        <CornerScene g={g} lines={lines} store={store} camera={camera} vMax={vMaxAll} />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {lines.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => preset === "lines" && setHeroId(l.id)}
              className={`flex items-center gap-2 px-2.5 py-1 rounded-md text-xs border backdrop-blur bg-black/50 ${l.hero ? "border-white/30 text-fg" : "border-white/10 text-fg-muted"} ${preset === "lines" ? "cursor-pointer hover:border-white/30" : "cursor-default"}`}
            >
              <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: l.color }} />
              {l.label}
              <span className="font-mono text-fg-faint">{l.result.profile.totalTime.toFixed(2)}s</span>
            </button>
          ))}
        </div>
        <div className="absolute right-3 bottom-3 flex gap-2">
          <Toggle
            options={[{ value: "orbit", label: "Orbit" }, { value: "chase", label: "Chase" }, { value: "top", label: "Top" }]}
            value={camera}
            onChange={(v) => setCamera(v as CameraMode)}
          />
        </div>
        <div className="absolute left-3 bottom-3 flex items-center gap-2">
          <Button variant="ghost" onClick={() => store.set({ playing: !playing })}>
            {playing ? "Pause" : "Play"}
          </Button>
          <Button variant="ghost" onClick={() => store.set({ t: 0 })}>Restart</Button>
          <Toggle
            options={[{ value: "0.5", label: "½×" }, { value: "1", label: "1×" }, { value: "2", label: "2×" }]}
            value={String(rate)}
            onChange={(v) => store.set({ rate: Number(v) })}
          />
        </div>
        {hero.result.offTrack > 0 && (
          <div className="absolute right-3 top-3 px-2.5 py-1 rounded-md bg-brake/20 border border-brake/50 text-brake text-xs font-mono">
            no legal line — runs wide
          </div>
        )}
      </div>

      {/* controls */}
      <div className="grid gap-4 @lg:grid-cols-[1fr_1fr] @4xl:grid-cols-1 @4xl:content-start">
        <div className="panel p-4 space-y-4">
          <div>
            <div className="eyebrow mb-2">Car</div>
            <Toggle
              options={Object.entries(CARS).map(([k, c]) => ({ value: k, label: c.name }))}
              value={carKey}
              onChange={(v) => setCarKey(v as keyof typeof CARS)}
            />
            <div className="text-xs text-fg-faint mt-1.5">{car.note}</div>
          </div>

          {preset !== "lines" && (
            <Slider
              label="Apex position"
              value={apex}
              min={0.2}
              max={0.85}
              step={0.01}
              format={(v) => `${apexLabel(v)} · ${Math.round(v * 100)}%`}
              onChange={setApex}
              hint="Where the car touches the inside of the corner. 50% is the geometric middle."
            />
          )}

          {preset !== "lines" && (
            <Slider
              label="Straight after the corner"
              value={exit}
              min={40}
              max={500}
              step={10}
              unit=" m"
              onChange={setExit}
              hint="Longer straight → exit speed matters more."
            />
          )}

          {preset === "lab" && (
            <>
              <Slider label="Corner angle" value={angleDeg} min={45} max={170} step={5} unit="°" onChange={setAngleDeg} />
              <Slider label="Corner radius" value={radius} min={22} max={110} step={2} unit=" m" onChange={setRadius} />
              <Slider label="Track width" value={width} min={8} max={16} step={0.5} unit=" m" onChange={setWidth} />
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="ghost"
                  onClick={() => {
                    const best = bestLineOverall(g, car, vEntry);
                    if (best.params) setApex(Number(best.params.apex.toFixed(2)));
                  }}
                >
                  Find fastest apex
                </Button>
                <Button variant="ghost" onClick={() => setShowGhost((v) => !v)}>
                  {showGhost ? "Hide ghost" : "Show ghost"}
                </Button>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Stat label="Time to end" value={hero.result.profile.totalTime.toFixed(2)} unit="s" tone="accent" />
          {lines.length > 1 && (() => {
            const other = lines.find((l) => !l.hero)!;
            const gap = other.result.profile.totalTime - hero.result.profile.totalTime;
            return (
              <Stat
                label={preset === "lines" ? "vs next best" : "vs geometric"}
                value={`${gap >= 0 ? "+" : ""}${gap.toFixed(2)}`}
                unit="s"
                tone={gap >= 0 ? "throttle" : "brake"}
                sub={gap >= 0 ? "you gain" : "you lose"}
              />
            );
          })()}
          <Stat label="Min corner speed" value={Math.round(hero.result.profile.minSpeed * 3.6)} unit="km/h" tone="speed" />
          <Stat label="Speed at end" value={Math.round(hero.result.profile.exitSpeed * 3.6)} unit="km/h" tone="speed" />
        </div>
      </div>

      {/* chart */}
      <div className="@4xl:col-span-2 panel p-3">
        <div className="flex items-center justify-between px-1 mb-1 flex-wrap gap-2">
          <span className="eyebrow">Speed · throttle · brake vs distance</span>
          <span className="text-xs text-fg-faint">Shaded band = the corner itself. Braking starts well before it.</span>
        </div>
        <SpeedChart lines={lines} store={store} g={g} />
      </div>
    </div>
    </div>
  );
}
