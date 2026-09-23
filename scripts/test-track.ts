import fs from "node:fs";
import { simulateLap, aiLap, type TrackData } from "../src/lib/track";
import { CARS } from "../src/lib/physics/speedProfile";
const raw = JSON.parse(fs.readFileSync("public/data/nordschleife.json", "utf8"));
const idx = Object.fromEntries(raw.columns.map((c: string, i: number) => [c, i]));
const track: TrackData = { name: raw.name, source: raw.source, length: raw.length, points: raw.points.map((p: number[]) => ({ x: p[idx.x], y: p[idx.y], h: p[idx.h], s: p[idx.s], wl: p[idx.wl], wr: p[idx.wr], aiSpeed: p[idx.aiSpeed] })) };
for (const k of Object.keys(CARS)) {
  const t0 = Date.now();
  const lap = simulateLap(track, CARS[k]);
  console.log(k, "lap", (lap.time/60).toFixed(2), "min", "vmax", (lap.vMax*3.6).toFixed(0), "km/h  min", (lap.profile.minSpeed*3.6).toFixed(0), "ms", Date.now()-t0);
}
const ai = aiLap(track);
console.log("AI lap", (ai.time/60).toFixed(2), "min vmax", (ai.vMax*3.6).toFixed(0));
// curvature sanity: min radius
const kmax = Math.max(...simulateLap(track, CARS.gt3).samples.map(s=>s.kappa));
console.log("min radius", (1/kmax).toFixed(1));
