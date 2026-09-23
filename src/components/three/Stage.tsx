"use client";

import { Environment, Lightformer, ContactShadows } from "@react-three/drei";

/**
 * Shared lighting for every 3D scene: a soft studio environment built from
 * light panels (no HDR download needed, so it works offline), one shadow-
 * casting key light, and a warm accent panel so the car paint picks up the
 * app's orange.
 */
export function Stage({ shadows = true, size = 60, contact = true }: { shadows?: boolean; size?: number; contact?: boolean }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <hemisphereLight args={["#b9c9d8", "#2a2c2f", 0.6]} />
      <directionalLight
        position={[30, 50, 20]}
        intensity={2.6}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-size}
        shadow-camera-right={size}
        shadow-camera-top={size}
        shadow-camera-bottom={-size}
        shadow-camera-near={1}
        shadow-camera-far={200}
        shadow-bias={-0.0004}
      />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.5} position={[0, 12, -12]} scale={[14, 6, 1]} color="#dfe9ff" />
        <Lightformer intensity={1.6} position={[-14, 6, 0]} rotation-y={Math.PI / 2} scale={[14, 4, 1]} />
        <Lightformer intensity={1.6} position={[14, 6, 0]} rotation-y={-Math.PI / 2} scale={[14, 4, 1]} />
        <Lightformer intensity={0.9} position={[0, 3, 16]} scale={[10, 2, 1]} color="#ff5a1f" />
        <Lightformer intensity={0.6} position={[0, -6, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} color="#1c2026" />
      </Environment>
      {contact && <ContactShadows position={[0, 0.01, 0]} opacity={0.5} scale={size * 2} blur={2.5} far={4} />}
    </>
  );
}
