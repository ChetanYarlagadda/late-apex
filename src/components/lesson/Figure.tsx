import type { ReactNode } from "react";

/** Wraps an interactive with a title bar and caption so lessons stay consistent. */
export function Figure({
  title,
  kind = "Interactive",
  caption,
  children,
}: {
  title: string;
  kind?: string;
  caption?: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="not-prose my-8 -mx-2 sm:mx-0">
      <div className="rounded-2xl border border-line bg-bg-panel overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-line">
          <span className="inline-block w-1.5 h-4 bg-accent skew-x-[-18deg]" />
          <span className="display text-sm tracking-wider">{title}</span>
          <span className="ml-auto eyebrow">{kind}</span>
        </div>
        <div className="p-3 sm:p-4">{children}</div>
      </div>
      {caption && (
        <figcaption className="mt-2 px-2 text-xs text-fg-faint leading-relaxed">{caption}</figcaption>
      )}
    </figure>
  );
}
