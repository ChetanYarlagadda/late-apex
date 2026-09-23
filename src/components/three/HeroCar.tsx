"use client";

import dynamic from "next/dynamic";

const Inner = dynamic(() => import("./HeroCarInner").then((m) => m.HeroCarInner), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-bg-elev" />,
});

export function HeroCar() {
  return <Inner />;
}
