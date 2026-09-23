import { LapExplorer } from "@/components/interactives/LapExplorer";

export const metadata = { title: "Nürburgring Nordschleife — Late Apex" };

export default function NurburgringPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="eyebrow">Track guide · 3D</div>
      <h1 className="display text-5xl mt-1">Nürburgring Nordschleife</h1>
      <p className="mt-3 text-fg-muted max-w-2xl leading-relaxed">
        20.8 km and ~300 m of elevation, drawn from Assetto Corsa&apos;s own racing line. Watch a
        simulated lap, jump to any corner, and read the line, braking zone and speed through it.
      </p>
      <div className="mt-6">
        <LapExplorer />
      </div>
    </main>
  );
}
