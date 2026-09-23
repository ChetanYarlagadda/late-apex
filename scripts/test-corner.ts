import { buildCorner, bestLineForApex, bestLineOverall, evaluateChain, offsetLineChain } from "../src/lib/physics/corner";
import { CARS } from "../src/lib/physics/speedProfile";

const g = buildCorner({ radius: 40, angle: Math.PI / 2, width: 12, entry: 150, exit: 200 });
const car = CARS.gt3;
console.log("centre samples", g.centre.length, "arcEnd", g.arcEnd);

const mid = evaluateChain(g, offsetLineChain(g, 0), car);
const inside = evaluateChain(g, offsetLineChain(g, 5), car);
console.log("middle: t=%s min=%s km/h off=%d", mid.profile.totalTime.toFixed(3), (mid.profile.minSpeed*3.6).toFixed(1), mid.offTrack);
console.log("inside: t=%s min=%s km/h off=%d", inside.profile.totalTime.toFixed(3), (inside.profile.minSpeed*3.6).toFixed(1), inside.offTrack);

let t0 = Date.now();
for (const a of [0.2, 0.35, 0.5, 0.65, 0.8]) {
  const r = bestLineForApex(g, car, a);
  console.log("apex %s: t=%s min=%s exit=%s off=%d turnIn=%s trackOut=%s brakeAt=%s", a, r.profile.totalTime.toFixed(3), (r.profile.minSpeed*3.6).toFixed(1), (r.profile.exitSpeed*3.6).toFixed(1), r.offTrack, r.params!.turnIn.toFixed(1), r.params!.trackOut.toFixed(1), r.profile.brakingPointS?.toFixed(1));
}
console.log("bestLineForApex x5 ms:", Date.now() - t0);
t0 = Date.now();
const best = bestLineOverall(g, car);
console.log("overall best apex", best.params, best.profile.totalTime.toFixed(3), "ms", Date.now() - t0);

// long straight after
const g2 = buildCorner({ radius: 40, angle: Math.PI / 2, width: 12, entry: 150, exit: 500 });
const b2 = bestLineOverall(g2, car);
console.log("long straight best apex", b2.params?.apex.toFixed(2), b2.profile.totalTime.toFixed(3));
const g3 = buildCorner({ radius: 40, angle: Math.PI / 2, width: 12, entry: 150, exit: 40 });
const b3 = bestLineOverall(g3, car);
console.log("short straight best apex", b3.params?.apex.toFixed(2), b3.profile.totalTime.toFixed(3));
