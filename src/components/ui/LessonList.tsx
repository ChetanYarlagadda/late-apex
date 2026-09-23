"use client";

import Link from "next/link";
import type { ModuleMeta } from "@/content/curriculum";
import { lessonId } from "@/content/curriculum";
import { useProgress } from "@/lib/progress";

export function LessonList({ module: m, current, compact = false }: { module: ModuleMeta; current?: string; compact?: boolean }) {
  const progress = useProgress();
  if (compact) {
    return (
      <ol className="panel divide-y divide-line overflow-hidden">
        {m.lessons.map((l, i) => {
          const id = lessonId(m.slug, l.slug);
          const done = Boolean(progress.completed[id]);
          const active = current === l.slug;
          return (
            <li key={l.slug}>
              <Link
                href={`/learn/${m.slug}/${l.slug}`}
                className={`flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${active ? "bg-accent-soft text-fg" : "text-fg-muted hover:bg-white/5 hover:text-fg"}`}
              >
                <span className={`w-5 h-5 rounded-full grid place-items-center text-[10px] font-mono shrink-0 border ${done ? "bg-throttle/20 border-throttle/60 text-throttle" : "border-line-strong text-fg-faint"}`}>
                  {done ? "✓" : i + 1}
                </span>
                <span className="leading-snug">{l.title}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <ol className="panel divide-y divide-line overflow-hidden">
      {m.lessons.map((l, i) => {
        const id = lessonId(m.slug, l.slug);
        const done = Boolean(progress.completed[id]);
        const quiz = progress.quiz[id];
        const active = current === l.slug;
        return (
          <li key={l.slug}>
            <Link
              href={`/learn/${m.slug}/${l.slug}`}
              className={`flex items-start gap-4 px-4 py-3.5 transition-colors ${active ? "bg-accent-soft" : "hover:bg-white/5"}`}
            >
              <span
                className={`mt-0.5 w-6 h-6 rounded-full grid place-items-center text-[11px] font-mono shrink-0 border ${
                  done ? "bg-throttle/20 border-throttle/60 text-throttle" : "border-line-strong text-fg-faint"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-fg font-medium">{l.title}</span>
                <span className="block text-sm text-fg-muted mt-0.5 leading-relaxed">{l.summary}</span>
                <span className="flex gap-3 mt-1.5 text-[11px] font-mono text-fg-faint">
                  <span>{l.minutes} min</span>
                  {l.interactive && <span className="text-speed">◆ {l.interactive}</span>}
                  {quiz && <span>quiz {quiz.score}/{quiz.total}</span>}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
