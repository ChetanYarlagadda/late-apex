<!-- header:start -->
<div align="center">

<img src=".github/assets/banner.png" alt="Racing technique, taught with 3D simulations A Next.js course for sim racers with physics labs and a 3D lap explorer of the Nordschleife." width="100%">

<br>

![framework: Next.js 16](https://img.shields.io/badge/framework-Next.js_16-1b1b1f?style=flat-square)
![3D: three.js](https://img.shields.io/badge/3D-three.js-1b1b1f?style=flat-square)
![content: MDX](https://img.shields.io/badge/content-MDX-1b1b1f?style=flat-square)
![track data: Assetto Corsa](https://img.shields.io/badge/track_data-Assetto_Corsa-1b1b1f?style=flat-square)
[![license: MIT](https://img.shields.io/badge/license-MIT-1b1b1f?style=flat-square)](LICENSE)

**[Run it](#run-it)** · **[What is in it](#what-is-in-it)** · **[Project layout](#project-layout)** · **[Adding a lesson](#adding-a-lesson)**

</div>
<!-- header:end -->

## What this is

Late Apex is a web app that teaches how to drive a race car faster in the simulator Assetto Corsa. Each lesson explains one idea, such as where to brake or which line to take through a corner, and lets you try it in an interactive 3D model.

The simulations are not animations. A **lap-time physics model written from scratch** computes speed, braking and the fastest line as you move a slider, and the same model drives a lap of a **real 20.8 km track** built from the game's data.

A personal racing academy for Assetto Corsa drivers: lessons on racing technique, vehicle
dynamics and engines, each taught with an interactive 3D simulation, plus a 3D explorer of the
Nürburgring Nordschleife built from the game's own racing line.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

`npm run build && npm start` for a production build. Node 20+.

## What is in it

| Route | What |
| --- | --- |
| `/` | Home: 3D hero car, module cards, labs |
| `/learn` | Curriculum — modules and lessons, with progress |
| `/learn/cornering/*` | Module 1: racing line, apex, braking, weight transfer, vision — 5 lessons |
| `/learn/powertrain/*` | Module 2: the four-stroke engine in 3D |
| `/lab/corner` | Corner Lab — shape a corner, move the apex, race your line vs the geometric one |
| `/lab/engine` | Engine Lab — cut-away inline-four, rev it, scrub the crank, torque/power curves |
| `/nurburgring` | Nordschleife explorer — 20.8 km in 3D with elevation, simulated lap, every corner named |
| `/telemetry` | Placeholder for the telemetry module (plan inside) |

Progress (completed lessons, quiz scores) is stored in `localStorage`.

## Project layout

```
src/
  app/                    routes (Next.js App Router)
  content/
    curriculum.ts         module + lesson metadata (client-safe)
    lessonLoaders.ts      lesson slug -> MDX import (server only)
    cornering/*.mdx       lesson text — components like <CornerSim/> are used inline
    powertrain/*.mdx
    nordschleife-corners.ts   named corners with lap distance and driving notes
  components/
    interactives/         CornerSim, FrictionCircle, WeightTransfer, EngineLab, LapExplorer
    three/                shared 3D: procedural Car, Stage lighting, ribbon/track geometry
    lesson/               Callout, Quiz, Exercise, Figure, LessonFooter
    ui/                   Nav, sliders, stats, module + lesson lists
  lib/
    physics/              path.ts (Béziers, curvature), speedProfile.ts (the lap-time model),
                          corner.ts (corner geometry + line optimiser), engine.ts (kinematics)
    track.ts              track loading + lap simulation on real track data
    progress.ts           localStorage progress store
    animStore.ts          tiny external store shared between 3D scenes and 2D charts
  mdx-components.tsx      which components MDX lessons can use without importing
public/data/nordschleife.json   the racing line, elevation and track edges (from AC)
scripts/parse_ai_line.py        converts an Assetto Corsa fast_lane.ai into that JSON
docs/ARCHITECTURE.md            how the physics and the app fit together, and what to build next
```

## Adding a lesson

1. Write `src/content/<module>/NN-slug.mdx`. Use `<Callout>`, `<Figure>`, `<Exercise>`, `<Quiz>`
   and any interactive (`<CornerSim preset="apex" />`, `<FrictionCircle />`, `<WeightTransfer />`,
   `<EngineLab />`, `<LapExplorer compact />`) directly — no imports needed.
2. Add its metadata to the module in `src/content/curriculum.ts`.
3. Register the import in `src/content/lessonLoaders.ts` under `"<module>/<slug>"`.

## Adding a track

Copy `content/tracks/<track>/<layout>/ai/fast_lane.ai` from your Assetto Corsa install and run

```bash
python scripts/parse_ai_line.py fast_lane.ai public/data/<track>.json --name "Track name"
```

then point `LapExplorerInner` at the new file (or add a track picker — see the architecture doc).

---

<div align="center">
<sub>Built by <a href="https://chetansaiyarlagadda.com">Chetan Sai Yarlagadda</a> · <a href="https://github.com/ChetanYarlagadda">more projects</a></sub>
</div>
