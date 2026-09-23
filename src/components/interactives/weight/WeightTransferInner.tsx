"use client";

import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Car, type CarHandle } from "@/components/three/Car";
import { Stage } from "@/components/three/Stage";
import { Slider, Stat, Button } from "@/components/ui/controls";

/**
 * Weight transfer.  Braking, accelerating and cornering do not change the
 * car's weight — they move it between the tyres, through the centre of
 * gravity.  Because a tyre's grip grows *less than proportionally* with load
 * (load sensitivity), moving load around always costs total grip.  That is the
 * physics behind "smooth is fast".
 */

const CAR = { mass: 1300, wheelbase: 2.7, track: 1.6, frontShare: 0.46 };
const G = 9.81;

type Loads = { FL: number; FR: number; RL: number; RR: number };

export function computeLoads(ax: number, ay: number, h: number): Loads {
  // ax: +ve accelerating (g).  ay: +ve turning right (g) -> load moves to the LEFT tyres.
  const W = CAR.mass * G;
  const dLong = (CAR.mass * ax * G * h) / CAR.wheelbase; // front -> rear when accelerating
  const dLat = (CAR.mass * ay * G * h) / CAR.track; // right -> left when turning right
  const front = W * CAR.frontShare - dLong;
  const rear = W * (1 - CAR.frontShare) + dLong;
  return {
    FL: Math.max(0, front / 2 + dLat / 2),
    FR: Math.max(0, front / 2 - dLat / 2),
    RL: Math.max(0, rear / 2 + dLat / 2),
    RR: Math.max(0, rear / 2 - dLat / 2),
  };
}

/** Tyre grip with load sensitivity: F = k · N^0.9 (so doubling the load gives less than double the grip). */
const gripOf = (N: number) => Math.pow(N, 0.9);

// the car faces +z, so its LEFT side is +x
const WHEEL_POS: Record<keyof Loads, [number, number]> = { FL: [0.9, 1.42], FR: [-0.9, 1.42], RL: [0.92, -1.42], RR: [-0.92, -1.42] };

function Scene({ ax, ay, loads, staticLoad }: { ax: number; ay: number; loads: Loads; staticLoad: number }) {
  const car = useRef<CarHandle>(null);
  useFrame((_, dt) => {
    // exaggerate ×2 so the body motion is readable
    // turning right (ay > 0) rolls the body to the left (outside): negative aLat in the car's frame
    car.current?.update({ speed: 0, steer: THREE.MathUtils.clamp(-ay * 0.4, -0.5, 0.5), aLat: -ay * G * 2, aLong: ax * G * 2 }, dt);
  });
  return (
    <>
      <Stage size={8} />
      <group position={[0, 0, 0]}>
        <Car ref={car} />
      </group>
      {(Object.keys(loads) as (keyof Loads)[]).map((k) => {
        const [x, z] = WHEEL_POS[k];
        const f = loads[k] / staticLoad; // 1 = static
        const hgt = Math.max(0.05, f * 0.9);
        const col = new THREE.Color().setHSL(0.58 - THREE.MathUtils.clamp(f - 0.5, 0, 1.2) * 0.45, 0.85, 0.55);
        return (
          <group key={k} position={[x * 1.7, 0, z * 1.35]}>
            <mesh position={[0, hgt / 2, 0]}>
              <cylinderGeometry args={[0.16, 0.16, hgt, 16]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.35} transparent opacity={0.85} />
            </mesh>
            <Html center position={[0, hgt + 0.25, 0]} style={{ pointerEvents: "none" }}>
              <div className="px-1.5 py-0.5 rounded bg-black/70 border border-white/10 font-mono text-[11px] whitespace-nowrap" style={{ color: `#${col.getHexString()}` }}>
                {k} {Math.round(loads[k] / G)} kg
              </div>
            </Html>
          </group>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <circleGeometry args={[6, 64]} />
        <meshStandardMaterial color="#14171c" roughness={0.9} />
      </mesh>
      <gridHelper args={[12, 24, "#2a2f38", "#1b1f26"]} position={[0, 0.002, 0]} />
      <OrbitControls enablePan={false} minDistance={6} maxDistance={20} minPolarAngle={0.4} maxPolarAngle={1.45} target={[0, 0.4, 0]} />
    </>
  );
}

export function WeightTransferInner() {
  const [ax, setAx] = useState(-0.8);
  const [ay, setAy] = useState(0.6);
  const [h, setH] = useState(0.5);

  const loads = useMemo(() => computeLoads(ax, ay, h), [ax, ay, h]);
  const staticLoads = useMemo(() => computeLoads(0, 0, h), [h]);
  const staticLoad = (CAR.mass * G) / 4;
  const totalGrip = (Object.values(loads) as number[]).reduce((a, n) => a + gripOf(n), 0);
  const staticGrip = (Object.values(staticLoads) as number[]).reduce((a, n) => a + gripOf(n), 0);
  const gripPct = (totalGrip / staticGrip) * 100;
  const frontGrip = gripOf(loads.FL) + gripOf(loads.FR);
  const rearGrip = gripOf(loads.RL) + gripOf(loads.RR);
  const balance = (frontGrip / (frontGrip + rearGrip)) * 100;

  const presets = [
    { name: "Static", ax: 0, ay: 0 },
    { name: "Hard braking", ax: -1.4, ay: 0 },
    { name: "Trail braking", ax: -0.8, ay: 0.9 },
    { name: "Mid-corner", ax: 0, ay: 1.3 },
    { name: "Power on exit", ax: 0.6, ay: 0.9 },
  ];

  return (
    <div className="@container">
      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="rounded-xl overflow-hidden border border-line bg-black aspect-[16/9] min-h-[300px] relative">
          <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 30, position: [8.5, 4.2, 9.5], near: 0.1, far: 100 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}>
            <Scene ax={ax} ay={ay} loads={loads} staticLoad={staticLoad} />
          </Canvas>
          <div className="absolute left-3 bottom-3 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <Button key={p.name} variant="ghost" className="!px-2.5 !py-1 !text-xs" onClick={() => { setAx(p.ax); setAy(p.ay); }}>
                {p.name}
              </Button>
            ))}
          </div>
          <div className="absolute right-3 top-3 eyebrow bg-black/50 px-2 py-1 rounded">body motion ×2</div>
        </div>

        <div className="grid gap-4 @lg:grid-cols-2 @4xl:grid-cols-1 @4xl:content-start">
          <div className="panel p-4 space-y-4">
            <Slider label="Braking ↔ Throttle" value={ax} min={-1.5} max={1.0} step={0.05} format={(v) => `${v > 0 ? "+" : ""}${v.toFixed(2)} g`} onChange={setAx} hint="Negative is braking. Load moves to the front." />
            <Slider label="Cornering (left ↔ right)" value={ay} min={-1.5} max={1.5} step={0.05} format={(v) => `${v > 0 ? "right " : v < 0 ? "left " : ""}${Math.abs(v).toFixed(2)} g`} onChange={setAy} hint="Load moves to the outside tyres." />
            <Slider label="Centre of gravity height" value={h} min={0.3} max={0.75} step={0.01} unit=" m" onChange={setH} hint="Lower CG = less transfer. This is why race cars are low." />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Total grip" value={gripPct.toFixed(1)} unit="%" tone={gripPct < 97 ? "brake" : "throttle"} sub="vs static" />
            <Stat label="Front grip share" value={balance.toFixed(0)} unit="%" tone={balance > 50 ? "speed" : "steer"} sub={balance > 49 ? "front bites → rotation" : "rear bites → stable / understeer"} />
            <Stat label="Heaviest tyre" value={Math.round(Math.max(...Object.values(loads)) / G)} unit="kg" />
            <Stat label="Lightest tyre" value={Math.round(Math.min(...Object.values(loads)) / G)} unit="kg" tone={Math.min(...Object.values(loads)) < 500 ? "brake" : "default"} />
          </div>
        </div>
      </div>
    </div>
  );
}
