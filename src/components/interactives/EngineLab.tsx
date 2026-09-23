"use client";

import dynamic from "next/dynamic";

const Inner = dynamic(() => import("./engine/EngineLabInner").then((m) => m.EngineLabInner), {
  ssr: false,
  loading: () => <div className="aspect-[16/9] rounded-xl border border-line bg-bg-elev grid place-items-center text-sm text-fg-faint">Loading 3D engine…</div>,
});

export function EngineLab() {
  return <Inner />;
}
