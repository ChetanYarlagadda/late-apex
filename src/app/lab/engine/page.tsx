import { EngineLab } from "@/components/interactives/EngineLab";

export const metadata = { title: "Engine Lab — Late Apex" };

export default function EngineLabPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8">
      <div className="eyebrow">Lab · 3D</div>
      <h1 className="display text-5xl mt-1">Engine Lab</h1>
      <p className="mt-3 text-fg-muted max-w-2xl leading-relaxed">
        A four-stroke inline-four, cut open. Rev it, slow it down, and watch each cylinder move
        through intake, compression, power and exhaust — then read the torque and power curves it
        produces.
      </p>
      <div className="mt-6">
        <EngineLab />
      </div>
    </main>
  );
}
