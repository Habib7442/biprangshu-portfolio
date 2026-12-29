/** Unit shapes that stand on y = 0, one metre each way, so scaling makes them rise. */
import { BufferAttribute, BufferGeometry, SphereGeometry } from "three";

function geometryFrom(positions: number[], normals: number[], index?: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  if (index) geometry.setIndex(index);
  return geometry;
}

/**
 * A box whose edges can be rounded by the same amount at any size. The points all sit
 * in the corners; shade.ts moves them apart along their normals.
 */
export function roundedBox() {
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const side of [-1, 1]) {
      const first = positions.length / 3;
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 4; i++) {
          const point = [0, 0, 0];
          const normal = [0, 0, 0];
          point[axis] = side * 0.5;
          point[u] = i < 2 ? -0.5 : 0.5;
          point[v] = j < 2 ? -0.5 : 0.5;
          normal[axis] = side;
          normal[u] = i === 0 ? -1 : i === 3 ? 1 : 0;
          normal[v] = j === 0 ? -1 : j === 3 ? 1 : 0;
          const length = Math.hypot(...normal);
          positions.push(point[0], point[1] + 0.5, point[2]);
          normals.push(...normal.map((n) => n / length));
        }
      }
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 3; i++) {
          const a = first + j * 4 + i;
          const quad = side > 0 ? [a, a + 1, a + 5, a, a + 5, a + 4] : [a, a + 5, a + 1, a, a + 4, a + 5];
          index.push(...quad);
        }
      }
    }
  }
  return geometryFrom(positions, normals, index);
}

type Vector = [number, number, number];

/** A small bush: folded paper leaves around a stem, in three rings. */
export function bush() {
  const positions: number[] = [];
  const normals: number[] = [];
  const face = (a: Vector, b: Vector, c: Vector) => {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const length = Math.hypot(...n) || 1;
    n = n.map((value) => value / length);
    // Both sides, each lit as the side it is.
    for (const [points, sign] of [[[a, b, c], 1], [[a, c, b], -1]] as const) {
      for (const point of points) {
        positions.push(...point);
        normals.push(n[0] * sign, n[1] * sign, n[2] * sign);
      }
    }
  };
  const rings = [
    { count: 7, out: 0.48, rise: 0.34, from: 0.06, width: 0.17 },
    { count: 6, out: 0.4, rise: 0.66, from: 0.14, width: 0.17 },
    { count: 4, out: 0.2, rise: 0.98, from: 0.24, width: 0.15 },
  ];
  rings.forEach(({ count, out, rise, from, width }, ring) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.6 + (i % 2) * 0.2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (reach: number, y: number, side: number): Vector => [
        c * reach - s * side,
        y,
        s * reach + c * side,
      ];
      const stem = at(0.02, from, 0);
      const heart = at(out * 0.55, from + (rise - from) * 0.8, 0);
      const left = at(out * 0.5, from + (rise - from) * 0.95, width / 1.6);
      const right = at(out * 0.5, from + (rise - from) * 0.95, -width / 1.6);
      const tip = at(out, rise, 0);
      face(stem, left, heart);
      face(stem, heart, right);
      face(heart, left, tip);
      face(heart, tip, right);
    }
  });
  return geometryFrom(positions, normals);
}

/** The crown of a tree: four smooth round shapes. One model, so all trees are copies. */
export function treeCrown() {
  const positions: number[] = [];
  const normals: number[] = [];
  const balls: [x: number, y: number, z: number, size: number][] = [
    [0, 0.62, 0, 0.72],
    [-0.27, 0.36, 0.1, 0.52],
    [0.28, 0.38, 0.06, 0.5],
    [0.02, 0.34, -0.26, 0.5],
  ];
  for (const [x, y, z, size] of balls) {
    const ball = new SphereGeometry(size / 2, 18, 12).toNonIndexed().translate(x, y, z);
    positions.push(...ball.getAttribute("position").array);
    normals.push(...ball.getAttribute("normal").array);
  }
  return geometryFrom(positions, normals);
}
