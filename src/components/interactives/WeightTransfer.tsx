"use client";

import dynamic from "next/dynamic";

const Inner = dynamic(() => import("./weight/WeightTransferInner").then((m) => m.WeightTransferInner), {
  ssr: false,
  loading: () => <div className="aspect-[16/9] rounded-xl border border-line bg-bg-elev grid place-items-center text-sm text-fg-faint">Loading 3D…</div>,
});

export function WeightTransfer() {
  return <Inner />;
}
