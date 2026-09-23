"use client";

import dynamic from "next/dynamic";
import type { CornerSimPreset } from "./corner/CornerSimInner";

/**
 * Client-only wrapper: three.js needs the browser, so the heavy scene is
 * code-split and skipped during server rendering.
 */
const Inner = dynamic(() => import("./corner/CornerSimInner").then((m) => m.CornerSimInner), {
  ssr: false,
  loading: () => (
    <div className="aspect-[16/10] min-h-[320px] rounded-xl border border-line bg-bg-elev grid place-items-center text-sm text-fg-faint">
      Loading 3D corner…
    </div>
  ),
});

export function CornerSim({ preset = "apex" }: { preset?: CornerSimPreset }) {
  return <Inner preset={preset} />;
}
