"use client";

import { useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Car, type CarHandle } from "./Car";
import { Stage } from "./Stage";

function Turntable() {
  const car = useRef<CarHandle>(null);
  const group = useRef<THREE.Group>(null!);
  useFrame((state, dt) => {
    group.current.rotation.y = 2.3 + state.clock.elapsedTime * 0.25;
    car.current?.update({ speed: 6, steer: Math.sin(state.clock.elapsedTime * 0.6) * 0.35, aLat: 0, aLong: 0 }, dt);
  });
  return (
    <group ref={group}>
      <Car ref={car} />
    </group>
  );
}

export function HeroCarInner() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 32, position: [7.5, 3.2, 8.5], near: 0.1, far: 100 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
    >
      <Stage size={8} />
      <Turntable />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]} receiveShadow>
        <circleGeometry args={[6, 64]} />
        <meshStandardMaterial color="#14171c" roughness={0.9} />
      </mesh>
      <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={0.6} maxPolarAngle={1.45} target={[0, 0.6, 0]} />
    </Canvas>
  );
}
