"use client";

import { useEffect, useMemo, useState } from "react";
import { createAnimStore } from "@/lib/animStore";
import { Button, Stat, Toggle } from "@/components/ui/controls";
import { CARS } from "@/lib/physics/speedProfile";
import { aiLap, formatLapTime, indexAtDistance, loadTrack, simulateLap, type Lap, type TrackData } from "@/lib/track";
import { nordschleifeCorners, type Corner } from "@/content/nordschleife-corners";
import { LapScene, type LapCamera } from "./LapScene";
import { LapChart } from "./LapChart";

type CarChoice = keyof typeof CARS | "ai";

export function LapExplorerInner({ compact = false }: { compact?: boolean }) {
  const [track, setTrack] = useState<TrackData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [carKey, setCarKey] = useState<CarChoice>("gt3");
  const [camera, setCamera] = useState<LapCamera>("overview");
  const [selected, setSelected] = useState<Corner | null>(null);
  const store = useMemo(() => createAnimStore({ t: 0, playing: true, rate: 8 }), []);
  const playing = store.useField("playing");
  const rate = store.useField("rate");

  useEffect(() => {
    loadTrack("/data/nordschleife.json").then(setTrack).catch((e) => setError(String(e)));
  }, []);

  const lap: Lap | null = useMemo(() => {
    if (!track) return null;
    return carKey === "ai" ? aiLap(track) : simulateLap(track, CARS[carKey]);
  }, [track, carKey]);

  const seekTo = (s: number) => {
    if (!lap || !track) return;
    const i = indexAtDistance(track, s);
    store.set({ t: lap.profile.points[i].t });
  };

  const selectCorner = (c: Corner) => {
    setSelected(c);
    setCamera("corner");
    // drop the car 250 m before the corner so you see the approach
    seekTo(Math.max(0, c.s - 250));
    store.set({ rate: 1, playing: true });
  };

  // stats for the selected corner (from the simulated lap)
  const cornerStats = useMemo(() => {
    if (!lap || !track || !selected) return null;
    const i0 = indexAtDistance(track, Math.max(0, selected.s - 200)), i1 = indexAtDistance(track, Math.min(track.length, selected.s + 150));
    let minV = Infinity, minI = i0, maxV = 0, brakeStart: number | null = null;
    for (let i = i0; i <= i1; i++) {
      const p = lap.profile.points[i];
      if (p.v < minV) { minV = p.v; minI = i; }
      if (p.v > maxV && i < minI + 1) maxV = p.v;
      if (brakeStart === null && p.brake > 0.1) brakeStart = p.s;
    }
    return { minV, entryV: maxV, brakeDistance: brakeStart !== null ? Math.max(0, track.points[minI].s - brakeStart) : null, elev: track.points[minI].h };
  }, [lap, track, selected]);

  if (error) return <div className="panel p-6 text-brake text-sm">Could not load track data: {error}</div>;
  if (!track || !lap) return <div className="aspect-[16/9] rounded-xl border border-line bg-bg-elev grid place-items-center text-sm text-fg-faint">Loading the Nordschleife…</div>;

  return (
    <div className="@container">
      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className={`rounded-xl overflow-hidden border border-line bg-black relative ${compact ? "aspect-[16/9]" : "aspect-[16/10]"} min-h-[360px]`}>
          <LapScene track={track} lap={lap} store={store} camera={camera} corners={nordschleifeCorners} selected={selected} onSelectCorner={selectCorner} />
          <div className="absolute left-3 top-3 flex flex-col gap-1.5 items-start">
            <LiveReadout store={store} lap={lap} track={track} />
          </div>
          <div className="absolute right-3 top-3">
            <Toggle
              options={[{ value: "overview", label: "Overview" }, { value: "chase", label: "Chase" }, { value: "corner", label: "Corner" }]}
              value={camera}
              onChange={(v) => { if (v === "corner" && !selected) selectCorner(nordschleifeCorners[18]); else setCamera(v as LapCamera); }}
            />
          </div>
          <div className="absolute left-3 bottom-3 flex items-center gap-2 flex-wrap">
            <Button variant="ghost" onClick={() => store.set({ playing: !playing })}>{playing ? "Pause" : "Play"}</Button>
            <Toggle
              options={[{ value: "1", label: "1×" }, { value: "4", label: "4×" }, { value: "8", label: "8×" }, { value: "20", label: "20×" }]}
              value={String(rate)}
              onChange={(v) => store.set({ rate: Number(v) })}
            />
          </div>
          <div className="absolute right-3 bottom-3 eyebrow bg-black/50 px-2 py-1 rounded">drag to orbit · scroll to zoom · click a name</div>
        </div>

        <div className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-1 @4xl:content-start">
          <div className="panel p-4 space-y-3">
            <div>
              <div className="eyebrow mb-2">Lap driven by</div>
              <Toggle
                options={[...Object.entries(CARS).map(([k, c]) => ({ value: k, label: c.name })), { value: "ai", label: "AC AI" }]}
                value={carKey}
                onChange={(v) => setCarKey(v as CarChoice)}
              />
              <div className="text-xs text-fg-faint mt-1.5">
                {carKey === "ai" ? "Speeds Assetto Corsa's AI targets on this line." : `${CARS[carKey].note}. Simulated from the line's curvature.`}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Lap time" value={formatLapTime(lap.time)} tone="accent" />
              <Stat label="Top speed" value={Math.round(lap.vMax * 3.6)} unit="km/h" tone="speed" />
            </div>
          </div>

          <div className="panel p-4">
            {selected ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="display text-lg">{selected.name}</div>
                  <div className="font-mono text-xs text-fg-faint">{(selected.s / 1000).toFixed(1)} km · {selected.dir === "L" ? "left" : selected.dir === "R" ? "right" : "section"}</div>
                </div>
                <p className="text-sm text-fg-muted mt-2 leading-relaxed">{selected.note}</p>
                {cornerStats && (
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <Stat label="Entry" value={Math.round(cornerStats.entryV * 3.6)} unit="km/h" />
                    <Stat label="Min" value={Math.round(cornerStats.minV * 3.6)} unit="km/h" tone="speed" />
                    <Stat label="Braking" value={cornerStats.brakeDistance !== null ? Math.round(cornerStats.brakeDistance) : "—"} unit="m" tone="brake" />
                  </div>
                )}
              </>
            ) : (
              <div className="text-sm text-fg-muted leading-relaxed">
                Click a corner name in the 3D view or the list below to fly there and watch the car take it.
              </div>
            )}
          </div>
        </div>

        <div className="@4xl:col-span-2 panel p-3">
          <div className="flex items-center justify-between px-1 mb-1 flex-wrap gap-2">
            <span className="eyebrow">Speed · elevation · corners — click to seek</span>
            <span className="text-xs text-fg-faint">Line = simulated speed · grey = elevation ({Math.round(Math.max(...track.points.map((p) => p.h)) - Math.min(...track.points.map((p) => p.h)))} m of climb)</span>
          </div>
          <LapChart track={track} lap={lap} store={store} corners={nordschleifeCorners} selected={selected} onSeek={(s) => { seekTo(s); }} />
        </div>

        {!compact && (
          <div className="@4xl:col-span-2 panel overflow-hidden">
            <div className="px-4 py-2.5 border-b border-line flex items-center justify-between">
              <span className="eyebrow">Every section, in lap order</span>
              <span className="text-xs text-fg-faint">{nordschleifeCorners.length} sections · positions from the AC racing line</span>
            </div>
            <ol className="grid sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-line">
              {nordschleifeCorners.map((c, i) => {
                const idx = indexAtDistance(track, c.s);
                const v = lap.profile.points[idx].v * 3.6;
                const active = selected?.name === c.name;
                return (
                  <li key={c.name}>
                    <button
                      type="button"
                      onClick={() => selectCorner(c)}
                      className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors ${active ? "bg-accent-soft" : "hover:bg-white/5"}`}
                    >
                      <span className="font-mono text-[10px] text-fg-faint w-5">{String(i + 1).padStart(2, "0")}</span>
                      <span className={`w-5 h-5 rounded grid place-items-center text-[10px] font-mono border ${c.dir === "L" ? "border-steer/50 text-steer" : c.dir === "R" ? "border-speed/50 text-speed" : "border-line text-fg-faint"}`}>{c.dir}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm text-fg truncate">{c.name}</span>
                        <span className="block text-[11px] font-mono text-fg-faint">{(c.s / 1000).toFixed(1)} km · ~{Math.round(v)} km/h</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

function LiveReadout({ store, lap, track }: { store: ReturnType<typeof createAnimStore>; lap: Lap; track: TrackData }) {
  const { t } = store.use();
  const pts = lap.profile.points;
  // binary search by time
  let lo = 0, hi = pts.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].t <= t) lo = mid; else hi = mid; }
  const p = pts[lo];
  const tp = track.points[lo];
  const next = nordschleifeCorners.find((c) => c.s > p.s) ?? nordschleifeCorners[0];
  return (
    <div className="px-3 py-2 rounded-lg bg-black/60 backdrop-blur border border-white/10 font-mono text-xs space-y-0.5">
      <div className="text-fg text-base">{formatLapTime(t)} <span className="text-fg-faint text-xs">/ {formatLapTime(lap.time)}</span></div>
      <div className="text-speed">{Math.round(p.v * 3.6)} km/h <span className="text-fg-faint">· {(p.s / 1000).toFixed(2)} km · {Math.round(tp.h)} m</span></div>
      <div className="text-fg-faint">next: <span className="text-fg-muted">{next.name}</span> in {Math.max(0, Math.round(next.s - p.s))} m</div>
    </div>
  );
}
