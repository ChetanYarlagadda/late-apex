import { CornerSim } from "@/components/interactives/CornerSim";

export const metadata = { title: "Corner Lab — Late Apex" };

export default function CornerLabPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="eyebrow">Lab · 3D</div>
      <h1 className="display text-5xl mt-1">Corner Lab</h1>
      <p className="mt-3 text-fg-muted max-w-2xl leading-relaxed">
        Shape any corner, pick where you apex, and race your line against the geometric one. The
        speed profile is computed the way lap-time simulators do it: a grip limit from curvature,
        an acceleration pass forward and a braking pass backward.
      </p>
      <div className="mt-6">
        <CornerSim preset="lab" />
      </div>
    </main>
  );
}
