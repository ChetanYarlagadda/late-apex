"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Stage } from "@/components/three/Stage";
import {
  ENGINE,
  STROKE_INFO,
  cycleAngleDeg,
  pistonHeight,
  rodAngle,
  strokeOf,
  valveLift,
} from "@/lib/physics/engine";
import type { AnimStore } from "@/lib/animStore";

/**
 * A cut-away inline-four.  The crank spins about the x axis; each cylinder
 * is a group at x = pitch * (i - 1.5).  Everything that moves is updated in
 * useFrame from the shared crank angle so React never re-renders per frame.
 */

const R = ENGINE.crankRadius, L = ENGINE.rodLength, BORE = ENGINE.bore;
const PISTON_H = 0.05;
const LINER_BOTTOM = L - R - 0.02;
const LINER_TOP = L + R + PISTON_H + 0.03; // head face
const CHAMBER = LINER_TOP - (L + R + PISTON_H); // clearance at TDC

const steel = <meshStandardMaterial color="#b9c0c8" metalness={0.9} roughness={0.35} />;
const darkSteel = <meshStandardMaterial color="#5b626b" metalness={0.8} roughness={0.5} />;

function Cylinder({ index, store, labels }: { index: number; store: AnimStore; labels: boolean }) {
  const piston = useRef<THREE.Group>(null!);
  const rod = useRef<THREE.Group>(null!);
  const crank = useRef<THREE.Group>(null!);
  const gas = useRef<THREE.Mesh>(null!);
  const gasMat = useRef<THREE.MeshStandardMaterial>(null!);
  const intake = useRef<THREE.Group>(null!);
  const exhaust = useRef<THREE.Group>(null!);
  const spark = useRef<THREE.Mesh>(null!);
  const label = useRef<HTMLDivElement>(null!);
  const x = ENGINE.pitch * (index - 1.5);
  const colors = useMemo(() => ({
    intake: new THREE.Color(STROKE_INFO.intake.color),
    compression: new THREE.Color(STROKE_INFO.compression.color),
    power: new THREE.Color(STROKE_INFO.power.color),
    exhaust: new THREE.Color(STROKE_INFO.exhaust.color),
  }), []);

  useFrame(() => {
    const { t: crankDeg } = store.get();
    const cyc = cycleAngleDeg(crankDeg, index);
    const th = (cyc * Math.PI) / 180;
    const yPin = pistonHeight(cyc);
    piston.current.position.y = yPin;
    // crank throw: rotate about x; pin at (y, z) = (R cos th, R sin th)
    crank.current.rotation.x = th;
    // rod from pin to piston pin
    const pinY = R * Math.cos(th), pinZ = R * Math.sin(th);
    rod.current.position.set(0, pinY, pinZ);
    rod.current.rotation.x = -rodAngle(cyc); // tilt toward the pin's z offset
    // gas column between piston crown and head
    const top = yPin + PISTON_H;
    const h = Math.max(0.004, LINER_TOP - top);
    gas.current.scale.y = h;
    gas.current.position.y = top + h / 2;
    const stroke = strokeOf(cyc);
    const c = colors[stroke];
    const compress = stroke === "compression" ? 0.25 + 0.5 * ((cyc - 180) / 180) : stroke === "power" ? 0.9 - 0.5 * ((cyc - 360) / 180) : 0.3;
    gasMat.current.color.copy(c);
    gasMat.current.emissive.copy(c);
    gasMat.current.emissiveIntensity = stroke === "power" ? 1.2 * (1 - (cyc - 360) / 180) + 0.2 : 0.15;
    gasMat.current.opacity = compress;
    // valves
    intake.current.position.y = -0.014 * valveLift(cyc, "intake");
    exhaust.current.position.y = -0.014 * valveLift(cyc, "exhaust");
    // spark flash just before TDC of the power stroke
    const flash = cyc > 350 && cyc < 380 ? 1 : 0;
    spark.current.scale.setScalar(flash ? 1 : 0.001);
    if (label.current) {
      label.current.textContent = `${index + 1} · ${STROKE_INFO[stroke].label.toUpperCase()}`;
      label.current.style.color = STROKE_INFO[stroke].color;
      label.current.style.borderColor = STROKE_INFO[stroke].color + "66";
    }
  });

  return (
    <group position={[x, 0, 0]}>
      {/* liner (transparent) */}
      <mesh position={[0, (LINER_BOTTOM + LINER_TOP) / 2, 0]}>
        <cylinderGeometry args={[BORE / 2 + 0.006, BORE / 2 + 0.006, LINER_TOP - LINER_BOTTOM, 32, 1, true]} />
        <meshPhysicalMaterial color="#9fb4c8" transparent opacity={0.16} roughness={0.1} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* gas */}
      <mesh ref={gas} position={[0, LINER_TOP - CHAMBER / 2, 0]}>
        <cylinderGeometry args={[BORE / 2, BORE / 2, 1, 24]} />
        <meshStandardMaterial ref={gasMat} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      {/* piston */}
      <group ref={piston}>
        <mesh position={[0, PISTON_H / 2, 0]} castShadow>
          <cylinderGeometry args={[BORE / 2 - 0.002, BORE / 2 - 0.002, PISTON_H, 32]} />
          {steel}
        </mesh>
        <mesh position={[0, PISTON_H / 2 + 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[BORE / 2 - 0.001, 0.0025, 8, 32]} />
          {darkSteel}
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.009, 0.009, BORE * 0.8, 12]} />
          {darkSteel}
        </mesh>
      </group>
      {/* connecting rod: box from pin to piston pin, length L, pivot at the crank pin */}
      <group ref={rod}>
        <mesh position={[0, L / 2, 0]} castShadow>
          <boxGeometry args={[0.02, L, 0.028]} />
          {steel}
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 20]} />
          {darkSteel}
        </mesh>
      </group>
      {/* crank throw: two webs + pin, rotating about x */}
      <group ref={crank}>
        {[-0.045, 0.045].map((dx) => (
          <mesh key={dx} position={[dx, R / 2, 0]} castShadow>
            <boxGeometry args={[0.024, R + 0.06, 0.07]} />
            {darkSteel}
          </mesh>
        ))}
        <mesh position={[0, R, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.07, 16]} />
          {steel}
        </mesh>
        {/* counterweights */}
        {[-0.045, 0.045].map((dx) => (
          <mesh key={`cw${dx}`} position={[dx, -R * 0.7, 0]}>
            <boxGeometry args={[0.024, R * 0.9, 0.09]} />
            {darkSteel}
          </mesh>
        ))}
      </group>
      {/* valves */}
      <group position={[0, LINER_TOP, -0.024]} ref={intake}>
        <mesh position={[0, 0.03, 0]} rotation={[0.15, 0, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.07, 8]} />
          {steel}
        </mesh>
        <mesh position={[0, -0.002, 0]} rotation={[0.15, 0, 0]}>
          <cylinderGeometry args={[0.017, 0.012, 0.006, 20]} />
          <meshStandardMaterial color={STROKE_INFO.intake.color} metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      <group position={[0, LINER_TOP, 0.024]} ref={exhaust}>
        <mesh position={[0, 0.03, 0]} rotation={[-0.15, 0, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.07, 8]} />
          {steel}
        </mesh>
        <mesh position={[0, -0.002, 0]} rotation={[-0.15, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.011, 0.006, 20]} />
          <meshStandardMaterial color="#ff3b5c" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      {/* spark plug + flash */}
      <mesh position={[0, LINER_TOP + 0.025, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.05, 8]} />
        <meshStandardMaterial color="#e9e9e9" roughness={0.4} />
      </mesh>
      <mesh ref={spark} position={[0, LINER_TOP - 0.006, 0]}>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshBasicMaterial color="#fff2c0" />
      </mesh>
      {labels && (
        <Html center position={[0, LINER_TOP + 0.11, 0]} style={{ pointerEvents: "none" }}>
          <div ref={label} className="px-1.5 py-0.5 rounded bg-black/70 border font-mono text-[10px] whitespace-nowrap" />
        </Html>
      )}
    </group>
  );
}

function Crankshaft() {
  const len = ENGINE.pitch * ENGINE.cylinders + 0.1;
  return (
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.02, 0.02, len, 20]} />
      {steel}
    </mesh>
  );
}

function Clock({ store }: { store: AnimStore }) {
  useFrame((_, dt) => {
    const s = store.get();
    if (!s.playing) return;
    // s.rate holds rpm; the visual speed is slowed 40× so strokes are readable
    const degPerSec = (s.rate / 60) * 360 / 40;
    store.set({ t: (s.t + degPerSec * dt) % 720 });
  });
  return null;
}

export function EngineScene({ store, labels = true }: { store: AnimStore; labels?: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 30, position: [0.75, 0.42, 0.9], near: 0.01, far: 20 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
    >
      <Stage size={1.2} contact={false} />
      <group position={[0, -0.12, 0]}>
        {/* head (translucent slab) */}
        <mesh position={[0, LINER_TOP + 0.02, 0]}>
          <boxGeometry args={[ENGINE.pitch * ENGINE.cylinders + 0.06, 0.03, 0.2]} />
          <meshPhysicalMaterial color="#3a4048" transparent opacity={0.25} roughness={0.5} metalness={0.4} depthWrite={false} />
        </mesh>
        {/* block */}
        <mesh position={[0, (LINER_BOTTOM + LINER_TOP) / 2 - 0.02, 0]}>
          <boxGeometry args={[ENGINE.pitch * ENGINE.cylinders + 0.06, LINER_TOP - LINER_BOTTOM - 0.02, 0.2]} />
          <meshPhysicalMaterial color="#2a2f36" transparent opacity={0.12} roughness={0.6} metalness={0.3} depthWrite={false} />
        </mesh>
        <Crankshaft />
        {[0, 1, 2, 3].map((i) => (
          <Cylinder key={i} index={i} store={store} labels={labels} />
        ))}
        {/* sump / base plate */}
        <mesh position={[0, -0.13, 0]} receiveShadow>
          <boxGeometry args={[1.1, 0.02, 0.5]} />
          <meshStandardMaterial color="#14171c" roughness={0.9} />
        </mesh>
      </group>
      <Clock store={store} />
      <OrbitControls enablePan={false} minDistance={0.5} maxDistance={2.5} target={[0, 0.05, 0]} />
    </Canvas>
  );
}
