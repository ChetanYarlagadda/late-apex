import type { ReactNode } from "react";

const tones = {
  tip: { border: "border-l-speed", label: "Driver's note", color: "text-speed" },
  physics: { border: "border-l-steer", label: "The physics", color: "text-steer" },
  warning: { border: "border-l-brake", label: "Common mistake", color: "text-brake" },
  track: { border: "border-l-accent", label: "On the Nordschleife", color: "text-accent" },
};

export function Callout({
  tone = "tip",
  title,
  children,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children: ReactNode;
}) {
  const t = tones[tone];
  return (
    <aside
      className={`not-prose my-6 rounded-r-xl border border-line border-l-4 ${t.border} bg-bg-panel px-5 py-4`}
    >
      <div className={`eyebrow ${t.color}`}>{title ?? t.label}</div>
      <div className="mt-1.5 text-[15px] leading-relaxed text-fg-muted [&_strong]:text-fg">
        {children}
      </div>
    </aside>
  );
}
