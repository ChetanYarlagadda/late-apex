"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Line, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Car, type CarHandle } from "@/components/three/Car";
import { Stage } from "@/components/three/Stage";
import { buildRibbon, buildStrip, speedColor, toWorld, type RibbonPoint } from "@/components/three/ribbon";
import { indexAtTime } from "@/lib/physics/speedProfile";
import type { AnimStore } from "@/lib/animStore";
import type { Lap, TrackData } from "@/lib/track";
import { indexAtDistance } from "@/lib/track";
import type { Corner } from "@/content/nordschleife-corners";

export type LapCamera = "overview" | "chase" | "corner";

/* ------------------------------------------------------------------ */

function TrackMesh({ track, lap }: { track: TrackData; lap: Lap }) {
  const { road, edgeL, edgeR, skirtL, skirtR, base } = useMemo(() => {
    const pts: RibbonPoint[] = track.points.map((p, i) => ({
      x: p.x, y: p.y, h: p.h, tx: lap.samples[i].tx, ty: lap.samples[i].ty, wl: p.wl, wr: p.wr,
    }));
    const minH = Math.min(...track.points.map((p) => p.h)) - 25;
    // skirts: vertical walls from each edge down to the base, so elevation reads in 3D
    const skirt = (side: "left" | "right") => {
      const n = pts.length;
      const pos = new Float32Array(n * 6);
      const idx: number[] = [];
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const nx = -p.ty, ny = p.tx;
        const sgn = side === "left" ? 1 : -1;
        const w = side === "left" ? p.wl : p.wr;
        const top = toWorld(p.x + sgn * nx * w, p.y + sgn * ny * w, p.h! - 0.05);
        const bot = toWorld(p.x + sgn * nx * w, p.y + sgn * ny * w, minH);
        pos.set([top.x, top.y, top.z, bot.x, bot.y, bot.z], i * 6);
        if (i < n - 1) {
          const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
          idx.push(a, b, c, b, d, c);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    return {
      road: buildRibbon(pts, { closed: true }),
      edgeL: buildStrip(pts, "left", 0.5, ["#e6e6e6", "#e6e6e6"], 1, 0.03),
      edgeR: buildStrip(pts, "right", 0.5, ["#e6e6e6", "#e6e6e6"], 1, 0.03),
      skirtL: skirt("left"),
      skirtR: skirt("right"),
      base: minH,
    };
  }, [track, lap]);

  const centre = useMemo(() => {
    const xs = track.points.map((p) => p.x), ys = track.points.map((p) => p.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }, [track]);

  return (
    <group>
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial color="#4a4d54" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={edgeL}><meshStandardMaterial vertexColors roughness={0.8} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={edgeR}><meshStandardMaterial vertexColors roughness={0.8} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={skirtL}><meshStandardMaterial color="#1c2230" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh geometry={skirtR}><meshStandardMaterial color="#1c2230" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[centre.x, base, -centre.y]}>
        <planeGeometry args={[9000, 9000]} />
        <meshStandardMaterial color="#0f1218" roughness={1} />
      </mesh>
      <gridHelper args={[9000, 90, "#1c222c", "#161b23"]} position={[centre.x, base + 0.5, -centre.y]} />
    </group>
  );
}

function RacingLine({ track, lap }: { track: TrackData; lap: Lap }) {
  const { points, colors } = useMemo(() => {
    const c = new THREE.Color();
    const pts: THREE.Vector3[] = [], cols: [number, number, number][] = [];
    for (let i = 0; i < track.points.length; i += 2) {
      const p = track.points[i];
      pts.push(toWorld(p.x, p.y, p.h + 0.4));
      cols.push(speedColor(lap.profile.points[i].v / lap.vMax, c).toArray() as [number, number, number]);
    }
    return { points: pts, colors: cols };
  }, [track, lap]);
  return <Line points={points} vertexColors={colors} lineWidth={2.5} />;
}

function CornerLabels({ track, corners, selected, onSelect }: { track: TrackData; corners: Corner[]; selected: string | null; onSelect: (c: Corner) => void }) {
  return (
    <group>
      {corners.map((c) => {
        const p = track.points[indexAtDistance(track, c.s)];
        const pos = toWorld(p.x, p.y, p.h);
        const active = selected === c.name;
        return (
          <group key={c.name} position={pos}>
            <mesh position={[0, 30, 0]}>
              <cylinderGeometry args={[0.6, 0.6, 60, 6]} />
              <meshBasicMaterial color={active ? "#ff5a1f" : "#5f6772"} transparent opacity={active ? 0.9 : 0.35} />
            </mesh>
            <Html center position={[0, 70, 0]} zIndexRange={[20, 0]}>
              <button
                type="button"
                onClick={() => onSelect(c)}
                className={`px-1.5 py-0.5 rounded border font-mono text-[10px] whitespace-nowrap transition-colors cursor-pointer ${
                  active ? "bg-accent text-black border-accent" : "bg-black/60 text-fg-muted border-white/10 hover:text-fg hover:border-white/30"
                }`}
              >
                {c.name}
              </button>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

function LapCar({ track, lap, store, camera, focus }: { track: TrackData; lap: Lap; store: AnimStore; camera: LapCamera; focus: THREE.Vector3 | null }) {
  const car = useRef<CarHandle>(null);
  const beacon = useRef<THREE.Mesh>(null!);
  const { camera: cam } = useThree();
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3(), target: new THREE.Vector3() }), []);

  useFrame((_, dt) => {
    const c = car.current;
    if (!c) return;
    const { t } = store.get();
    const fi = indexAtTime(lap.profile, t);
    const i0 = Math.floor(fi), i1 = Math.min(track.points.length - 1, i0 + 1), f = fi - i0;
    const a = track.points[i0], b = track.points[i1];
    const sa = lap.samples[i0], sb = lap.samples[i1];
    const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, h = a.h + (b.h - a.h) * f;
    const tx = sa.tx + (sb.tx - sa.tx) * f, ty = sa.ty + (sb.ty - sa.ty) * f;
    const slope = (b.h - a.h) / Math.max(0.5, b.s - a.s);
    c.group.position.set(x, h, -y);
    tmp.look.set(x + tx, h + slope, -(y + ty));
    c.group.lookAt(tmp.look);
    const p = lap.profile.points[i0];
    c.update({ speed: p.v, steer: Math.atan(2.8 * sa.kappaSigned), aLat: p.aLat * Math.sign(sa.kappaSigned || 1), aLong: p.aLong }, dt);
    beacon.current.position.set(x, h + 6, -y);
    beacon.current.visible = camera === "overview";

    if (camera === "chase") {
      tmp.pos.set(x - tx * 16, h + 6.5, -(y - ty * 16));
      cam.position.lerp(tmp.pos, 1 - Math.exp(-dt * 6));
      tmp.target.set(x + tx * 10, h + 1.2, -(y + ty * 10));
      cam.lookAt(tmp.target);
    } else if (camera === "corner" && focus) {
      cam.lookAt(focus);
    }
  });

  return (
    <>
      <Car ref={car} />
      <mesh ref={beacon}>
        <sphereGeometry args={[9, 16, 16]} />
        <meshBasicMaterial color="#ff5a1f" />
      </mesh>
    </>
  );
}

function Clock({ store, duration }: { store: AnimStore; duration: number }) {
  useFrame((_, dt) => {
    const s = store.get();
    if (!s.playing) return;
    let t = s.t + dt * s.rate;
    if (t > duration) t -= duration;
    store.set({ t });
  });
  return null;
}

function CameraRig({ mode, focus, centre }: { mode: LapCamera; focus: THREE.Vector3 | null; centre: THREE.Vector3 }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  useEffect(() => {
    if (mode === "overview") {
      camera.position.set(centre.x + 400, centre.y + 4300, centre.z + 3900);
      controls.current?.target.copy(centre);
    } else if (mode === "corner" && focus) {
      camera.position.set(focus.x + 90, focus.y + 70, focus.z + 110);
      controls.current?.target.copy(focus);
    }
    controls.current?.update();
  }, [mode, focus, centre, camera]);
  return <OrbitControls ref={controls} enabled={mode !== "chase"} maxPolarAngle={Math.PI / 2 - 0.02} minDistance={20} maxDistance={9000} makeDefault />;
}

/* ------------------------------------------------------------------ */

export function LapScene({
  track, lap, store, camera, corners, selected, onSelectCorner,
}: {
  track: TrackData; lap: Lap; store: AnimStore; camera: LapCamera; corners: Corner[]; selected: Corner | null; onSelectCorner: (c: Corner) => void;
}) {
  const centre = useMemo(() => {
    const xs = track.points.map((p) => p.x), ys = track.points.map((p) => p.y), hs = track.points.map((p) => p.h);
    return new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...hs) + Math.max(...hs)) / 2, -(Math.min(...ys) + Math.max(...ys)) / 2);
  }, [track]);
  const focus = useMemo(() => {
    if (!selected) return null;
    const p = track.points[indexAtDistance(track, selected.s)];
    return toWorld(p.x, p.y, p.h);
  }, [selected, track]);

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 40, near: 1, far: 30000, position: [2000, 3000, 4000] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, logarithmicDepthBuffer: true }}
      style={{ background: "radial-gradient(ellipse at 50% 0%, #182030 0%, #0b0d11 70%)" }}
    >
      <Stage size={100} shadows={false} contact={false} />
      <TrackMesh track={track} lap={lap} />
      <RacingLine track={track} lap={lap} />
      <CornerLabels track={track} corners={corners} selected={selected?.name ?? null} onSelect={onSelectCorner} />
      <LapCar track={track} lap={lap} store={store} camera={camera} focus={focus} />
      <Clock store={store} duration={lap.time} />
      <CameraRig mode={camera} focus={focus} centre={centre} />
    </Canvas>
  );
}
