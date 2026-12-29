/** Joins simple pieces into one shape with its colours, so a whole building is drawn in one go. */
import { BufferAttribute, BufferGeometry, type Color } from "three";
import type { ModelColour, Palette } from "./flat";

export type Vector = readonly [x: number, y: number, z: number];

export function builder(palette: Palette) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];

  /** A flat face. Its corners run anticlockwise as seen from outside. */
  function face(corners: Vector[], colour: Color) {
    const [a, b, c] = corners;
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const length = Math.hypot(...n) || 1;
    for (let i = 1; i < corners.length - 1; i++) {
      for (const corner of [a, corners[i], corners[i + 1]]) {
        positions.push(...corner);
        normals.push(n[0] / length, n[1] / length, n[2] / length);
        colours.push(colour.r, colour.g, colour.b);
      }
    }
  }

  const self = {
    face: (corners: Vector[], colour: ModelColour) => face(corners, palette[colour]),
    /** From a low corner to a high one. */
    box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, colour: ModelColour) {
      self.slab([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, colour);
    },
    /** An outline in x and y, anticlockwise, drawn out from one z to another. It must be convex. */
    slab(outline: (readonly [number, number])[], z0: number, z1: number, colour: ModelColour) {
      const c = palette[colour];
      face(outline.map(([x, y]) => [x, y, z1]), c);
      face([...outline].reverse().map(([x, y]) => [x, y, z0]), c);
      outline.forEach(([x, y], i) => {
        const [nx, ny] = outline[(i + 1) % outline.length];
        face([[x, y, z1], [x, y, z0], [nx, ny, z0], [nx, ny, z1]], c);
      });
    },
    done() {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
      geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
      geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3));
      return geometry;
    },
  };
  return self;
}
