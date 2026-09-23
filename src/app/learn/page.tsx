import Link from "next/link";
import { modules } from "@/content/curriculum";
import { LessonList } from "@/components/ui/LessonList";

export const metadata = { title: "Curriculum — Late Apex" };

export default function LearnPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="eyebrow">Curriculum</div>
      <h1 className="display text-5xl mt-2">Everything, in the order it makes sense</h1>
      <p className="mt-4 text-fg-muted max-w-2xl leading-relaxed">
        Start with cornering — it is where lap time lives and every other module refers back to it.
        Each lesson is 10–15 minutes: read, play with the simulator, then take the drill onto the
        Nordschleife.
      </p>

      <div className="mt-10 space-y-10">
        {modules.map((m) => (
          <section key={m.slug} id={m.slug} className="grid lg:grid-cols-[280px_1fr] gap-6">
            <div>
              <div className="font-mono text-xs text-fg-faint">Module 0{m.number}</div>
              <h2 className="display text-2xl mt-1">
                {m.status === "live" ? <Link href={`/learn/${m.slug}`} className="hover:text-accent">{m.title}</Link> : m.title}
              </h2>
              <div className="text-sm text-accent mt-1">{m.tagline}</div>
              <p className="text-sm text-fg-muted mt-3 leading-relaxed">{m.description}</p>
            </div>
            <div>
              {m.lessons.length > 0 && <LessonList module={m} />}
              {m.planned && (
                <div className={`${m.lessons.length ? "mt-3" : ""} panel p-4`}>
                  <div className="eyebrow mb-2">{m.lessons.length ? "Next up in this module" : "Planned lessons"}</div>
                  <ol className="space-y-1.5">
                    {m.planned.map((p, i) => (
                      <li key={p} className="text-sm text-fg-muted flex gap-3">
                        <span className="font-mono text-fg-faint w-5 shrink-0">{String(m.lessons.length + i + 1).padStart(2, "0")}</span>
                        {p}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
