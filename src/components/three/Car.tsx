"use client";

import { useMemo, useRef, forwardRef, useImperativeHandle } from "react";
import * as THREE from "three";

/**
 * A procedural low-poly GT car, built from two extruded side profiles
 * (body + glasshouse) plus wheels, wing and lights.  Facing +z, wheels on
 * y = 0, ~4.6 m long, 1.9 m wide.  No external model files needed — and
 * because it is parametric, the same component draws the ghost car.
 *
 * Replace with a GLTF (drei's useGLTF) later if you want a specific car; keep
 * the same forward axis and origin and everything else keeps working.
 */

export type CarHandle = {
  group: THREE.Group;
  /** call every frame with live state so the wheels spin / body rolls */
  update: (state: { speed: number; steer: number; aLat: number; aLong: number }, dt: number) => void;
};

function profileShape(points: [number, number][]) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
  s.closePath();
  return s;
}

export const Car = forwardRef<CarHandle, { color?: string; opacity?: number; wheelsSteer?: boolean }>(
  function Car({ color = "#ff5a1f", opacity = 1, wheelsSteer = true }, ref) {
    const group = useRef<THREE.Group>(null!);
    const body = useRef<THREE.Group>(null!);
    const wheels = useRef<THREE.Group[]>([]);
    const frontHubs = useRef<THREE.Group[]>([]);

    const { bodyGeo, cabinGeo } = useMemo(() => {
      // side profile in the (z, y) plane, extruded along x (width)
      const bodyProfile: [number, number][] = [
        [-2.25, 0.3], [2.28, 0.3], [2.36, 0.5], [2.28, 0.66], [1.1, 0.82],
        [-1.2, 0.9], [-2.15, 0.86], [-2.32, 0.7],
      ];
      const cabinProfile: [number, number][] = [
        [1.08, 0.8], [0.4, 1.2], [-0.62, 1.24], [-1.3, 1.02], [-1.36, 0.86],
      ];
      const mk = (pts: [number, number][], width: number, bevel: number) => {
        const geo = new THREE.ExtrudeGeometry(profileShape(pts), {
          depth: width,
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 3,
          curveSegments: 4,
        });
        // extrude goes along +z in shape space; rotate so shape (z,y) -> world (z,y) and depth -> x
        geo.rotateY(Math.PI / 2);
        geo.translate(-width / 2, 0, 0);
        geo.computeVertexNormals();
        return geo;
      };
      return { bodyGeo: mk(bodyProfile, 1.6, 0.07), cabinGeo: mk(cabinProfile, 1.42, 0.05) };
    }, []);

    useImperativeHandle(ref, () => ({
      group: group.current,
      update: ({ speed, steer, aLat, aLong }, dt) => {
        const spin = (speed / 0.34) * dt;
        wheels.current.forEach((w) => w && (w.rotation.x += spin));
        if (wheelsSteer) frontHubs.current.forEach((h) => h && (h.rotation.y = THREE.MathUtils.clamp(steer, -0.5, 0.5)));
        if (body.current) {
          // roll to the outside of the corner, pitch nose-down under braking
          body.current.rotation.z = THREE.MathUtils.lerp(body.current.rotation.z, (aLat / 9.81) * 0.06, 0.2);
          body.current.rotation.x = THREE.MathUtils.lerp(body.current.rotation.x, (-aLong / 9.81) * 0.05, 0.2);
        }
      },
    }));

    const paint = (
      <meshPhysicalMaterial
        color={color}
        metalness={0.5}
        roughness={0.32}
        clearcoat={1}
        clearcoatRoughness={0.08}
        transparent={opacity < 1}
        opacity={opacity}
      />
    );
    const dark = <meshStandardMaterial color="#15171a" metalness={0.3} roughness={0.55} transparent={opacity < 1} opacity={opacity} />;
    const rubber = <meshStandardMaterial color="#0c0d0f" roughness={0.95} transparent={opacity < 1} opacity={opacity} />;
    const rim = <meshStandardMaterial color="#8d949c" metalness={0.9} roughness={0.35} transparent={opacity < 1} opacity={opacity} />;

    // wheels sit slightly proud of the (narrow) body so they read from every angle
    const wheelPositions: [number, number, number][] = [
      [-0.9, 0.34, 1.42], [0.9, 0.34, 1.42], [-0.92, 0.34, -1.42], [0.92, 0.34, -1.42],
    ];

    return (
      <group ref={group}>
        <group ref={body}>
          <mesh geometry={bodyGeo} castShadow receiveShadow>{paint}</mesh>
          <mesh geometry={cabinGeo} castShadow>
            <meshPhysicalMaterial color="#0d151c" metalness={0.2} roughness={0.12} clearcoat={1} transparent opacity={Math.min(opacity, 0.95)} />
          </mesh>
          {/* front splitter + rear diffuser */}
          <mesh position={[0, 0.28, 2.3]} castShadow><boxGeometry args={[1.8, 0.05, 0.3]} />{dark}</mesh>
          <mesh position={[0, 0.32, -2.28]}><boxGeometry args={[1.5, 0.12, 0.2]} />{dark}</mesh>
          {/* rear wing */}
          <mesh position={[0, 1.14, -2.05]} rotation={[0.18, 0, 0]} castShadow><boxGeometry args={[1.5, 0.04, 0.32]} />{dark}</mesh>
          <mesh position={[-0.75, 1.14, -2.05]}><boxGeometry args={[0.02, 0.22, 0.38]} />{dark}</mesh>
          <mesh position={[0.75, 1.14, -2.05]}><boxGeometry args={[0.02, 0.22, 0.38]} />{dark}</mesh>
          <mesh position={[-0.45, 1.0, -2.02]}><boxGeometry args={[0.04, 0.26, 0.06]} />{dark}</mesh>
          <mesh position={[0.45, 1.0, -2.02]}><boxGeometry args={[0.04, 0.26, 0.06]} />{dark}</mesh>
          {/* wheel arches */}
          {[[-0.86, 1.42], [0.86, 1.42], [-0.88, -1.42], [0.88, -1.42]].map(([x, z], i) => (
            <mesh key={`arch${i}`} position={[x, 0.62, z]} castShadow>
              <boxGeometry args={[0.34, 0.3, 1.0]} />
              {paint}
            </mesh>
          ))}
          {/* side skirts */}
          <mesh position={[-0.82, 0.32, 0]}><boxGeometry args={[0.08, 0.1, 2.0]} />{dark}</mesh>
          <mesh position={[0.82, 0.32, 0]}><boxGeometry args={[0.08, 0.1, 2.0]} />{dark}</mesh>
          {/* lights */}
          {[-0.62, 0.62].map((x) => (
            <mesh key={`h${x}`} position={[x, 0.58, 2.3]}>
              <boxGeometry args={[0.36, 0.1, 0.06]} />
              <meshStandardMaterial color="#ffffff" emissive="#dfe9ff" emissiveIntensity={2} />
            </mesh>
          ))}
          {[-0.62, 0.62].map((x) => (
            <mesh key={`t${x}`} position={[x, 0.74, -2.3]}>
              <boxGeometry args={[0.4, 0.08, 0.04]} />
              <meshStandardMaterial color="#ff2020" emissive="#ff2a2a" emissiveIntensity={1.5} />
            </mesh>
          ))}
        </group>

        {wheelPositions.map((p, i) => (
          <group
            key={i}
            position={p}
            ref={(el) => { if (el && i < 2) frontHubs.current[i] = el; }}
          >
            <group ref={(el) => { if (el) wheels.current[i] = el; }}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.34, 0.34, 0.26, 20]} />
                {rubber}
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]} position={[i % 2 === 0 ? -0.09 : 0.09, 0, 0]}>
                <cylinderGeometry args={[0.23, 0.23, 0.12, 12]} />
                {rim}
              </mesh>
            </group>
          </group>
        ))}
      </group>
    );
  },
);
