import type { ReactNode } from "react";

/** An "on track" drill to do in Assetto Corsa after the lesson. */
export function Exercise({
  title = "On track",
  car,
  track = "Nürburgring Nordschleife",
  laps,
  children,
}: {
  title?: string;
  car?: string;
  track?: string;
  laps?: string;
  children: ReactNode;
}) {
  return (
    <section className="not-prose my-10 rounded-2xl border border-accent/40 bg-gradient-to-br from-accent-soft to-transparent p-6">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="inline-block w-2 h-6 bg-accent skew-x-[-18deg]" />
        <h3 className="display text-xl">{title}</h3>
        <div className="ml-auto flex gap-2 flex-wrap text-xs font-mono text-fg-muted">
          {car && <span className="px-2 py-0.5 rounded bg-black/30 border border-line">{car}</span>}
          <span className="px-2 py-0.5 rounded bg-black/30 border border-line">{track}</span>
          {laps && <span className="px-2 py-0.5 rounded bg-black/30 border border-line">{laps}</span>}
        </div>
      </div>
      <div className="mt-4 text-[15px] leading-relaxed text-fg-muted [&_strong]:text-fg [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">
        {children}
      </div>
    </section>
  );
}
