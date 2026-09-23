"use client";

import Link from "next/link";
import type { ModuleMeta } from "@/content/curriculum";
import { lessonId } from "@/content/curriculum";
import { useProgress } from "@/lib/progress";

export function ModuleCard({ module: m }: { module: ModuleMeta }) {
  const progress = useProgress();
  const done = m.lessons.filter((l) => progress.completed[lessonId(m.slug, l.slug)]).length;
  const live = m.status === "live";
  const href = live ? `/learn/${m.slug}` : "/learn";

  return (
    <Link
      href={href}
      className={`panel p-5 flex flex-col gap-3 transition-colors ${live ? "hover:border-accent/50" : "opacity-75 hover:opacity-100"}`}
    >
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs text-fg-faint">0{m.number}</span>
        <span className="display text-xl">{m.title}</span>
        <span className={`ml-auto text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded ${live ? "bg-throttle/15 text-throttle" : "bg-white/5 text-fg-faint"}`}>
          {live ? "live" : "planned"}
        </span>
      </div>
      <p className="text-sm text-fg-muted leading-relaxed">{m.description}</p>
      {live ? (
        <div className="mt-auto flex items-center gap-3 text-xs font-mono text-fg-muted">
          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-accent" style={{ width: `${(done / m.lessons.length) * 100}%` }} />
          </div>
          <span>{done}/{m.lessons.length}</span>
        </div>
      ) : (
        <div className="mt-auto text-xs text-fg-faint">{m.planned?.length} lessons planned</div>
      )}
    </Link>
  );
}
