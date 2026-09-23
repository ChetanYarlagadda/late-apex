"use client";

import dynamic from "next/dynamic";

const Inner = dynamic(() => import("./nurburgring/LapExplorerInner").then((m) => m.LapExplorerInner), {
  ssr: false,
  loading: () => <div className="aspect-[16/10] min-h-[360px] rounded-xl border border-line bg-bg-elev grid place-items-center text-sm text-fg-faint">Loading the Nordschleife…</div>,
});

export function LapExplorer({ compact = false }: { compact?: boolean }) {
  return <Inner compact={compact} />;
}
