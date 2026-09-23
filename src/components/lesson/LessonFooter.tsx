"use client";

import Link from "next/link";
import { progressActions, useProgress } from "@/lib/progress";
import { Button } from "@/components/ui/controls";

export function LessonFooter({
  lessonId,
  prev,
  next,
  moduleHref,
}: {
  lessonId: string;
  prev?: { href: string; title: string };
  next?: { href: string; title: string };
  moduleHref: string;
}) {
  const progress = useProgress();
  const done = Boolean(progress.completed[lessonId]);

  return (
    <div className="not-prose mt-12 border-t border-line pt-6">
      <div className="flex items-center gap-3 flex-wrap">
        {done ? (
          <>
            <span className="inline-flex items-center gap-2 text-throttle text-sm">
              <span className="inline-block w-2 h-2 rounded-full bg-throttle" /> Completed
            </span>
            <button
              type="button"
              className="text-xs text-fg-faint hover:text-fg-muted"
              onClick={() => progressActions.unmark(lessonId)}
            >
              undo
            </button>
          </>
        ) : (
          <Button onClick={() => progressActions.markComplete(lessonId)}>Mark lesson complete</Button>
        )}
      </div>
      <div className="mt-6 grid sm:grid-cols-2 gap-3">
        {prev ? (
          <Link
            href={prev.href}
            className="panel px-4 py-3 hover:border-line-strong transition-colors"
          >
            <div className="eyebrow">← Previous</div>
            <div className="text-sm mt-1">{prev.title}</div>
          </Link>
        ) : (
          <Link href={moduleHref} className="panel px-4 py-3 hover:border-line-strong transition-colors">
            <div className="eyebrow">← Module</div>
            <div className="text-sm mt-1">Back to lesson list</div>
          </Link>
        )}
        {next ? (
          <Link
            href={next.href}
            className="panel px-4 py-3 text-right hover:border-accent/60 transition-colors"
          >
            <div className="eyebrow">Next →</div>
            <div className="text-sm mt-1">{next.title}</div>
          </Link>
        ) : (
          <Link href="/learn" className="panel px-4 py-3 text-right hover:border-accent/60 transition-colors">
            <div className="eyebrow">Module done →</div>
            <div className="text-sm mt-1">Pick the next module</div>
          </Link>
        )}
      </div>
    </div>
  );
}
