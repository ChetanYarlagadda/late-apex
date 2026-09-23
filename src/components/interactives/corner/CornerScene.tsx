"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Car, type CarHandle } from "@/components/three/Car";
import { Stage } from "@/components/three/Stage";
import { buildRibbon, buildStrip, speedColor, toWorld, type RibbonPoint } from "@/components/three/ribbon";
import type { CornerGeometry, LineResult } from "@/lib/physics/corner";
import { indexAtTime } from "@/lib/physics/speedProfile";
import type { AnimStore } from "@/lib/animStore";
import { noiseTexture } from "@/components/three/textures";

export type SceneLine = {
  id: string;
  label: string;
  color: string;
  result: LineResult;
  /** the "hero" line gets markers + speed colouring; others are drawn flat */
  hero?: boolean;
};

export type CameraMode = "orbit" | "chase" | "top";

/* ------------------------------------------------------------------ */

function TrackSurface({ g }: { g: CornerGeometry }) {
  const asphalt = useMemo(() => noiseTexture(256, 0.16, 36), []);
  const grass = useMemo(() => noiseTexture(256, 0.22, 120), []);
  const { road, kerbIn, kerbOut, edgeL, edgeR } = useMemo(() => {
    const pts: RibbonPoint[] = g.centre.map((c) => ({
      x: c.x, y: c.y, tx: c.tx, ty: c.ty, wl: g.width / 2, wr: g.width / 2,
    }));
    const arcLen = g.radius * g.angle;
    const inArc = pts.filter((_, i) => g.centre[i].s >= g.entry - 6 && g.centre[i].s <= g.entry + arcLen + 6);
    const exitKerb = pts.filter((_, i) => g.centre[i].s >= g.entry + arcLen * 0.6 && g.centre[i].s <= g.entry + arcLen + 40);
    return {
      road: buildRibbon(pts),
      kerbIn: buildStrip(inArc, "right", 1.1, ["#d8323f", "#f2f2f2"], 2.5),
      kerbOut: buildStrip(exitKerb, "left", 1.1, ["#d8323f", "#f2f2f2"], 2.5),
      edgeL: buildStrip(pts, "left", 0.18, ["#e9e9e9", "#e9e9e9"], 1, 0.015),
      edgeR: buildStrip(pts, "right", 0.18, ["#e9e9e9", "#e9e9e9"], 1, 0.015),
    };
  }, [g]);

  return (
    <group>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color="#4a4d54" roughness={0.9} metalness={0.02} side={THREE.DoubleSide} map={asphalt} />
      </mesh>
      <mesh geometry={kerbIn} receiveShadow><meshStandardMaterial vertexColors roughness={0.7} /></mesh>
      <mesh geometry={kerbOut} receiveShadow><meshStandardMaterial vertexColors roughness={0.7} /></mesh>
      <mesh geometry={edgeL}><meshStandardMaterial vertexColors roughness={0.8} /></mesh>
      <mesh geometry={edgeR}><meshStandardMaterial vertexColors roughness={0.8} /></mesh>
      {/* grass / gravel */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[g.radius, -0.05, -g.radius]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial color="#39482f" roughness={1} map={grass} />
      </mesh>
    </group>
  );
}

function LinePath({ line, vMax }: { line: SceneLine; vMax: number }) {
  const { points, colors } = useMemo(() => {
    const pts = line.result.samples.map((s) => toWorld(s.x, s.y, 0.06));
    const c = new THREE.Color();
    const cols = line.result.profile.points.map((p) => {
      if (line.hero) return speedColor(p.v / vMax, c).toArray() as [number, number, number];
      return new THREE.Color(line.color).toArray() as [number, number, number];
    });
    return { points: pts, colors: cols };
  }, [line, vMax]);
  return (
    <Line
      points={points}
      vertexColors={colors}
      lineWidth={line.hero ? 4 : 2.2}
      transparent
      opacity={line.hero ? 1 : 0.7}
      dashed={false}
    />
  );
}

function Marker({ x, y, color, label, sub }: { x: number; y: number; color: string; label: string; sub?: string }) {
  const p = toWorld(x, y, 0);
  return (
    <group position={p}>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.25, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} />
      </mesh>
      <Html center position={[0, 2.2, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <div className="px-2 py-1 rounded-md text-[11px] font-mono whitespace-nowrap border bg-black/70 backdrop-blur"
          style={{ color, borderColor: color + "66" }}>
          {label}
          {sub && <span className="text-white/60 ml-1">{sub}</span>}
        </div>
      </Html>
    </group>
  );
}

function HeroMarkers({ line }: { line: SceneLine }) {
  const { profile, samples, params } = line.result;
  const at = (s: number | null | undefined) => {
    if (s == null) return null;
    const i = Math.min(samples.length - 1, Math.max(0, Math.round(s)));
    return samples[i];
  };
  const brake = at(profile.brakingPointS);
  const apexIdx = samples.reduce((best, s, i) => (s.kappa > samples[best].kappa ? i : best), 0);
  const apex = samples[apexIdx];
  const full = at(profile.fullThrottleS);
  const turnIn = params ? at(samples.findIndex((s) => s.kappa > 1e-4)) : null;
  return (
    <group>
      {brake && <Marker x={brake.x} y={brake.y} color="#ff3b5c" label="Brake" sub={`${Math.round(profile.points[Math.round(brake.s)]?.v * 3.6)} km/h`} />}
      {turnIn && turnIn !== brake && <Marker x={turnIn.x} y={turnIn.y} color="#f6c945" label="Turn-in" />}
      {apex && <Marker x={apex.x} y={apex.y} color="#ff5a1f" label="Apex" sub={`${Math.round(profile.minSpeed * 3.6)} km/h`} />}
      {full && <Marker x={full.x} y={full.y} color="#3ddc84" label="Full throttle" />}
    </group>
  );
}

/** Drives one car along a line, reading the shared clock. */
function RunningCar({ line, store, chase }: { line: SceneLine; store: AnimStore; chase: boolean }) {
  const car = useRef<CarHandle>(null);
  const { camera } = useThree();
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), camTarget: new THREE.Vector3() }), []);

  useFrame((_, dt) => {
    const c = car.current;
    if (!c) return;
    const { t } = store.get();
    const { profile, samples } = line.result;
    const fi = indexAtTime(profile, t);
    const i0 = Math.floor(fi), i1 = Math.min(samples.length - 1, i0 + 1), f = fi - i0;
    const s0 = samples[i0], s1 = samples[i1];
    const x = s0.x + (s1.x - s0.x) * f, y = s0.y + (s1.y - s0.y) * f;
    const tx = s0.tx + (s1.tx - s0.tx) * f, ty = s0.ty + (s1.ty - s0.ty) * f;
    c.group.position.set(x, 0, -y);
    tmp.look.set(x + tx, 0, -(y + ty));
    c.group.lookAt(tmp.look);
    const p = profile.points[i0];
    // steering angle from curvature (bicycle model, 2.8 m wheelbase).
    // kappaSigned < 0 is a right-hander; negative rotation.y on a +z-facing car turns the wheels right.
    const steer = Math.atan(2.8 * s0.kappaSigned);
    c.update({ speed: p.v, steer, aLat: p.aLat * Math.sign(s0.kappaSigned || 1), aLong: p.aLong }, dt);

    if (chase) {
      // camera 12 m behind and 5 m above, looking a little ahead of the car
      tmp.pos.set(x - tx * 12, 5.5, -(y - ty * 12));
      // frame-rate independent smoothing: same feel at 30 or 144 fps
      camera.position.lerp(tmp.pos, 1 - Math.exp(-dt * 5));
      tmp.camTarget.set(x + tx * 6, 0.8, -(y + ty * 6));
      camera.lookAt(tmp.camTarget);
    }
  });

  return <Car ref={car} color={line.color} opacity={line.hero ? 1 : 0.55} />;
}

function Clock({ store, duration }: { store: AnimStore; duration: number }) {
  useFrame((_, dt) => {
    const s = store.get();
    if (!s.playing) return;
    let t = s.t + dt * s.rate;
    if (t > duration + 1.2) t = 0;
    store.set({ t });
  });
  return null;
}

function CameraRig({ mode, g }: { mode: CameraMode; g: CornerGeometry }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const target = useMemo(() => toWorld(g.radius * 0.5, g.radius * 0.4, 0), [g]);
  useEffect(() => {
    if (mode === "orbit") {
      camera.position.set(target.x - 48, 42, target.z + 72);
      camera.lookAt(target);
    } else if (mode === "top") {
      camera.position.set(target.x, 240, target.z + 0.01);
      camera.lookAt(target);
    }
    controls.current?.target.copy(target);
    controls.current?.update();
  }, [mode, camera, target]);
  return (
    <OrbitControls
      ref={controls}
      enabled={mode !== "chase"}
      enablePan={mode === "orbit"}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minDistance={15}
      maxDistance={400}
      makeDefault
    />
  );
}

/* ------------------------------------------------------------------ */

export function CornerScene({
  g,
  lines,
  store,
  camera,
  vMax,
}: {
  g: CornerGeometry;
  lines: SceneLine[];
  store: AnimStore;
  camera: CameraMode;
  vMax: number;
}) {
  const duration = Math.max(...lines.map((l) => l.result.profile.totalTime));
  const hero = lines.find((l) => l.hero) ?? lines[0];
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 45, near: 0.5, far: 2000, position: [-40, 50, 90] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ background: "linear-gradient(#0b0d11, #141820)" }}
    >
      <fog attach="fog" args={["#10131a", 300, 900]} />
      <Stage size={120} contact={false} />
      <TrackSurface g={g} />
      {lines.map((l) => <LinePath key={l.id} line={l} vMax={vMax} />)}
      <HeroMarkers line={hero} />
      {lines.map((l) => <RunningCar key={l.id} line={l} store={store} chase={camera === "chase" && l.hero === true} />)}
      <Clock store={store} duration={duration} />
      <CameraRig mode={camera} g={g} />
    </Canvas>
  );
}
