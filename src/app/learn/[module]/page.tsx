import Link from "next/link";
import { notFound } from "next/navigation";
import { getModule, modules } from "@/content/curriculum";
import { LessonList } from "@/components/ui/LessonList";

export function generateStaticParams() {
  return modules.filter((m) => m.status === "live").map((m) => ({ module: m.slug }));
}

export default async function ModulePage({ params }: PageProps<"/learn/[module]">) {
  const { module: slug } = await params;
  const m = getModule(slug);
  if (!m || m.status !== "live") notFound();

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/learn" className="text-sm text-fg-muted hover:text-fg">← Curriculum</Link>
      <div className="font-mono text-xs text-fg-faint mt-6">Module 0{m.number}</div>
      <h1 className="display text-5xl mt-1">{m.title}</h1>
      <div className="text-accent mt-2">{m.tagline}</div>
      <p className="mt-4 text-fg-muted max-w-2xl leading-relaxed">{m.description}</p>
      <div className="mt-8">
        <LessonList module={m} />
      </div>
      {m.planned && (
        <div className="mt-6 panel p-4">
          <div className="eyebrow mb-2">Coming next in this module</div>
          <ul className="text-sm text-fg-muted space-y-1">
            {m.planned.map((p) => <li key={p}>· {p}</li>)}
          </ul>
        </div>
      )}
    </main>
  );
}
