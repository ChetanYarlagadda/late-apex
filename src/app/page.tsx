import Link from "next/link";
import { modules, totalLessons } from "@/content/curriculum";
import { HeroCar } from "@/components/three/HeroCar";
import { ModuleCard } from "@/components/ui/ModuleCard";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5">
      {/* hero */}
      <section className="grid lg:grid-cols-[1.05fr_1fr] gap-8 items-center pt-10 pb-6 lg:pt-16">
        <div>
          <div className="eyebrow fade-up">Personal racing academy · Assetto Corsa · Nürburgring</div>
          <h1 className="display text-[3.2rem] leading-[0.95] sm:text-7xl mt-4 fade-up-2">
            Learn to race.
            <br />
            <span className="text-accent">See</span> why it works.
          </h1>
          <p className="mt-6 text-lg text-fg-muted max-w-xl leading-relaxed fade-up-3">
            Racing lines, braking, grip, engines and aero — each idea taught with a simulation you can
            drive with sliders, then practised on the Nordschleife.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 fade-up-3">
            <Link
              href="/learn/cornering/the-racing-line"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-accent text-black font-medium hover:bg-[#ff7a49] transition-colors"
            >
              Start lesson 1 →
            </Link>
            <Link
              href="/nurburgring"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-line bg-white/5 hover:bg-white/10 transition-colors"
            >
              Explore the Nordschleife in 3D
            </Link>
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-4 max-w-md fade-up-3">
            {[
              [String(totalLessons), "lessons live"],
              ["5", "interactive labs"],
              ["20.8 km", "of track data"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="font-mono text-2xl text-fg">{v}</dt>
                <dd className="text-xs text-fg-faint mt-0.5">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-2xl border border-line bg-bg-panel overflow-hidden aspect-[4/3] lg:aspect-square relative">
          <HeroCar />
          <div className="absolute left-4 bottom-4 eyebrow">drag to orbit · procedural GT car</div>
        </div>
      </section>

      {/* modules */}
      <section className="mt-12">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="eyebrow">Curriculum</div>
            <h2 className="display text-3xl mt-1">Four modules, one lap</h2>
          </div>
          <Link href="/learn" className="text-sm text-fg-muted hover:text-fg">All lessons →</Link>
        </div>
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          {modules.map((m) => (
            <ModuleCard key={m.slug} module={m} />
          ))}
        </div>
      </section>

      {/* labs */}
      <section className="mt-16">
        <div className="eyebrow">Labs</div>
        <h2 className="display text-3xl mt-1">Simulators you can drive with sliders</h2>
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { href: "/lab/corner", title: "Corner Lab", desc: "Shape a corner, move the apex, race your line against the geometric one.", tag: "3D" },
            { href: "/lab/engine", title: "Engine Lab", desc: "A four-stroke inline-four you can rev, with the torque curve it produces.", tag: "3D" },
            { href: "/nurburgring", title: "Nürburgring", desc: "The Nordschleife in 3D from Assetto Corsa's own line — every corner named.", tag: "3D" },
            { href: "/learn/cornering/braking-and-trail-braking", title: "Friction Circle", desc: "Drag the grip vector; watch braking and turning fight for the same tyre.", tag: "2D" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="panel p-5 hover:border-accent/50 transition-colors group">
              <div className="flex items-center justify-between">
                <span className="display text-lg">{l.title}</span>
                <span className="eyebrow">{l.tag}</span>
              </div>
              <p className="mt-2 text-sm text-fg-muted leading-relaxed">{l.desc}</p>
              <div className="mt-3 text-xs text-accent opacity-0 group-hover:opacity-100 transition-opacity">Open →</div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
