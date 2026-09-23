export const metadata = { title: "Telemetry — Late Apex" };

export default function TelemetryPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <div className="eyebrow">Coming next</div>
      <h1 className="display text-5xl mt-1">Your laps, on the lessons</h1>
      <p className="mt-4 text-fg-muted leading-relaxed">
        Assetto Corsa publishes live telemetry through shared memory and UDP: speed, throttle,
        brake, steering, gear, RPM, tyre temperatures and slip, track position and lap times. The
        plan is a small Python service on the gaming PC that logs every lap to Parquet, and this
        page overlays your laps on the Nordschleife explorer — your line vs the reference, brake
        traces per corner, and time lost or gained through each section.
      </p>
      <div className="mt-8 grid sm:grid-cols-3 gap-3">
        {[
          ["1 · Capture", "Python reader for AC shared memory → one Parquet file per lap."],
          ["2 · Analyse", "Split laps into the named sections, compute deltas vs your best."],
          ["3 · Coach", "Each lesson links to the corners where your data says it applies."],
        ].map(([t, d]) => (
          <div key={t} className="panel p-4">
            <div className="display text-lg">{t}</div>
            <p className="text-sm text-fg-muted mt-1 leading-relaxed">{d}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
