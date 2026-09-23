import * as THREE from "three";

/**
 * Geometry helpers that turn a centreline into road surfaces.
 * Path frame is (x, y forward, h up); three.js is (x, h, -y).
 */
export type RibbonPoint = {
  x: number;
  y: number;
  /** height, m (0 for flat corners) */
  h?: number;
  /** unit tangent */
  tx: number;
  ty: number;
  /** distance to the left edge and right edge, m */
  wl: number;
  wr: number;
};

export const toWorld = (x: number, y: number, h = 0) => new THREE.Vector3(x, h, -y);

/** Left normal of tangent (tx,ty) in the path frame. */
const leftNormal = (tx: number, ty: number) => ({ x: -ty, y: tx });

export function buildRibbon(points: RibbonPoint[], opts: { uvScale?: number; closed?: boolean } = {}) {
  const n = points.length;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices: number[] = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (i > 0) dist += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    const nrm = leftNormal(p.tx, p.ty);
    const L = toWorld(p.x + nrm.x * p.wl, p.y + nrm.y * p.wl, p.h ?? 0);
    const R = toWorld(p.x - nrm.x * p.wr, p.y - nrm.y * p.wr, p.h ?? 0);
    positions.set([L.x, L.y, L.z], i * 6);
    positions.set([R.x, R.y, R.z], i * 6 + 3);
    const v = dist * (opts.uvScale ?? 0.1);
    uvs.set([0, v], i * 4);
    uvs.set([1, v], i * 4 + 2);
    if (i < n - 1 || opts.closed) {
      const a = i * 2, b = i * 2 + 1;
      const c = ((i + 1) % n) * 2, d = ((i + 1) % n) * 2 + 1;
      // wound so the face normal points up (+y) in world space
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** A thin strip (kerb / edge line) along one side of the road, with alternating colours. */
export function buildStrip(
  points: RibbonPoint[],
  side: "left" | "right",
  width: number,
  colors: [string, string],
  period = 2,
  lift = 0.02,
) {
  const n = points.length;
  const positions = new Float32Array(n * 2 * 3);
  const colorArr = new Float32Array(n * 2 * 3);
  const indices: number[] = [];
  const cA = new THREE.Color(colors[0]), cB = new THREE.Color(colors[1]);
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (i > 0) dist += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    const nrm = leftNormal(p.tx, p.ty);
    const sign = side === "left" ? 1 : -1;
    const w = side === "left" ? p.wl : p.wr;
    const outer = toWorld(p.x + sign * nrm.x * w, p.y + sign * nrm.y * w, (p.h ?? 0) + lift);
    const inner = toWorld(p.x + sign * nrm.x * (w - width), p.y + sign * nrm.y * (w - width), (p.h ?? 0) + lift);
    positions.set([outer.x, outer.y, outer.z], i * 6);
    positions.set([inner.x, inner.y, inner.z], i * 6 + 3);
    const c = Math.floor(dist / period) % 2 === 0 ? cA : cB;
    colorArr.set([c.r, c.g, c.b], i * 6);
    colorArr.set([c.r, c.g, c.b], i * 6 + 3);
    if (i < n - 1) {
      const a = i * 2, b = i * 2 + 1, c2 = (i + 1) * 2, d = (i + 1) * 2 + 1;
      indices.push(a, b, c2, b, d, c2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colorArr, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Map a speed fraction (0..1) to a colour: brake-red -> amber -> speed-cyan. */
export function speedColor(f: number, out = new THREE.Color()) {
  const t = THREE.MathUtils.clamp(f, 0, 1);
  const red = new THREE.Color("#ff3b5c"), amber = new THREE.Color("#f6c945"), cyan = new THREE.Color("#4cc9f0");
  if (t < 0.5) return out.copy(red).lerp(amber, t / 0.5);
  return out.copy(amber).lerp(cyan, (t - 0.5) / 0.5);
}
