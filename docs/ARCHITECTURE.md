# How Late Apex works

This document explains the reasoning behind the code, not just what it does — so you can change
the physics, add lessons, and eventually plug your own telemetry in.

## 1. The physics core (`src/lib/physics`)

Everything visual sits on one idea from lap-time simulation.

### The speed profile (`speedProfile.ts`)

Given a path (a list of points with curvature κ = 1/R at each), and a car (friction coefficient μ,
mass, power, drag), the fastest way along that path is found in three passes:

1. **Corner speed limit.** The tyres can give at most `a_max = μ·g` of total acceleration.
   Cornering alone needs `v²·κ`, so at every point `v_lim = sqrt(a_max / κ)`. On a straight κ→0
   and the limit is the car's top speed.
2. **Forward pass.** Start at the entry speed and, point by point, accelerate as hard as the
   engine and the *remaining* grip allow, never exceeding `v_lim`. Remaining grip is the friction
   circle: if cornering uses `a_lat`, only `sqrt(a_max² − a_lat²)` is left to accelerate with.
3. **Backward pass.** From the end, walk backwards braking as hard as the remaining grip allows,
   so the car always arrives at each `v_lim` in time. Take the minimum of the two passes.

Time is then `Σ ds / v`. Throttle and brake traces fall out of the change in speed between points.
The same function drives the Corner Lab (synthetic corners) and the Nordschleife explorer (real
line); the only difference is where the path comes from.

*Exercise for later:* add gradient. On a slope θ, gravity adds `g·sin θ` to the longitudinal
acceleration (helping downhill, hurting uphill). The Nordschleife JSON already has heights, so the
slope between points is `(h[i+1] − h[i]) / ds`. Add it to `engineAccel` and to the braking limit and
the Kesselchen climb will slow the simulated car the way it slows a real one.

### Paths and curvature (`path.ts`)

Synthetic corners are chains of cubic Béziers because a Bézier has an *analytic* curvature
(`(x'y'' − y'x'') / |r'|³`), so the speed limit is exact and smooth. Chains are resampled at 1 m
spacing by walking a dense table of arc length. Real tracks are polylines; there curvature comes
from a three-point circle fit with a small moving average, because GPS-style data is noisy and a
noisy κ makes a spiky speed trace.

### Corners and lines (`corner.ts`)

A corner is an entry straight, a constant-radius arc and an exit straight. A *racing line* through
it is defined by three points — turn-in on the outer edge, apex on the inner edge, track-out on
the outer edge — joined by two Béziers whose tangents match the road direction at each end and
the arc direction at the apex. The `apex` parameter (0…1) slides the apex along the inner edge:
early, geometric, late.

`bestLineForApex` grid-searches the turn-in and track-out distances (9×9 candidates) and keeps the
fastest line that stays on the road. `bestLineOverall` repeats that over 14 apex positions. Each
candidate is a few hundred samples, so a full search is ~30 ms — fast enough to run on every
slider move. This is a toy lap-time optimiser, and it independently "discovers" the late apex when
a long straight follows; that is the whole point of lesson 2.

### The engine (`engine.ts`)

Slider-crank kinematics: piston height `r·cos θ + sqrt(l² − r²·sin² θ)`, rod tilt from
`asin(r·sin θ / l)`, valves lifted on a half-sine over their stroke. The torque curve is a
hand-drawn plausible 2.0 L shape; power is `T·ω`. Cylinders are offset in the 720° cycle to give
the 1-3-4-2 firing order.

## 2. Track data (`scripts/parse_ai_line.py`, `src/lib/track.ts`)

Assetto Corsa ships each track with an AI line (`ai/fast_lane.ai`). Version 7 of the format is
a header, `count` points of `(x, y, z, length, id)`, then per point 18 floats including the AI's
target speed and — crucially — `sideLeft`/`sideRight`, the distance from the line to each track
edge. That gives us the racing line, the elevation and the road width in one file.

Coordinates: AC's world is left-handed with y up. We keep `(x, z)` as the horizontal "path frame"
and `y` as height; three.js gets `(x, h, −z)`, which preserves turn directions. The Karussell
comes out as a left-hander and the net lap rotation is 360°, as it should be.

Named corners (`nordschleife-corners.ts`) are keyed by lap distance. Their positions were read off
the curvature and elevation signature of the line (tight radii, the lowest point at Ex-Mühle, the
long Döttinger Höhe straight, the Hohenrain chicane before the line). If a label is off, move its
`s` — the notes and stats follow.

## 3. The app (`src/app`, `src/components`)

**Lessons are MDX.** Each lesson is a Markdown file that can drop React components inline. The
components available without imports are listed in `src/mdx-components.tsx`. Lesson metadata lives
in `curriculum.ts` (safe to import from client components); the MDX imports live in
`lessonLoaders.ts`, kept separate so the client bundle never pulls every lesson in. The lesson page
awaits the loader, so each lesson is its own code-split chunk.

**3D is client-only.** Every interactive is wrapped with `next/dynamic({ ssr: false })` so the
three.js scene is neither rendered on the server nor part of the initial JS. Inside a scene,
animation happens in `useFrame` and mutates three.js objects directly; React never re-renders per
frame.

**One clock, two consumers.** `animStore.ts` is a 40-line external store. The 3D scene advances
`t` every frame; the SVG chart's playhead subscribes with `useSyncExternalStore` and re-renders at
frame rate — but only that tiny component. Controls subscribe to single fields (`useField`) so a
moving playhead does not re-render the whole simulator. (Re-rendering the `<Canvas>` on every frame
was the first bug in this project; the fix is that split.)

**The car is procedural.** `three/Car.tsx` extrudes two side profiles (body, glasshouse) and adds
wheels, wing, lights. It exposes `update({ speed, steer, aLat, aLong })` so any scene can spin the
wheels, steer the fronts and roll/pitch the body from physics values. Swap it for a GLTF with
drei's `useGLTF` when you want a specific car; keep the same origin and forward axis (+z).

**Track surfaces are ribbons.** `three/ribbon.ts` turns a centreline with left/right widths into an
indexed triangle strip (road), a thin coloured strip (kerbs, edge lines) and, on the Nordschleife,
vertical skirts down to a base plane so elevation reads in 3D.

**Design tokens** are CSS variables in `globals.css`, exposed to Tailwind through `@theme`.
Semantic data colours — throttle green, brake red, speed cyan, accent orange — are used the same
way in every chart and scene.

## 4. What to build next

In rough order of value:

1. **Telemetry capture.** A Python service on the gaming PC reading AC's shared memory
   (`acpmf_physics`, `acpmf_graphics`, `acpmf_static` — the `pyaccsharedmemory`-style readers) at
   ~50 Hz, writing one Parquet file per lap: time, lap distance, speed, throttle, brake, steer, gear,
   rpm, x/z position, tyre temps and slip. Export the JSON the explorer already understands and
   overlay your lap on the simulated one: same chart, second line.
2. **Corner-by-corner deltas.** With laps split by `nordschleife-corners.ts`, compute time lost or
   gained per section versus your best lap. Lessons can then deep-link: "your Aremberg braking is
   40 m too early — see lesson 3".
3. **Gradient in the profile** (see §1) and a **gear model** so the explorer can show gear and rpm.
4. **More lessons.** The `planned` lists in `curriculum.ts` are the outline. Tyres (slip angle, the
   grip curve) and understeer/oversteer are the natural next module; aero is the one that most
   changes the speed profile (μ that grows with speed).
5. **A track picker** for other AC tracks — the parser and explorer are already generic.
