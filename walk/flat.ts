import { BufferAttribute, BufferGeometry, Color } from "three";
import type { Point, Shape, Token } from "@/lib/house/drawing";

/** Paper in the model is a warm white, not the page's pure white. The rest are mixed from tokens. */
export type ModelColour = Token | "white" | "linen" | "stone" | "wood" | "leaf" | "clay" | "gap" | "straw" | "sage" | "line" | "model-ground";
export type Palette = Record<ModelColour, Color>;

/** The colours come from the page's own tokens, so they can't drift apart. */
export function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const read = (token: string) => new Color(style.getPropertyValue(`--color-${token}`).trim());
  const wood = read("model-wood");
  const white = new Color().setRGB(0.785, 0.735, 0.7);
  return {
    neel: read("neel"),
    "neel-deep": read("neel-deep"),
    wall: read("wall"),
    "wall-soft": read("wall-soft"),
    paper: read("paper"),
    floor: read("floor"),
    "floor-deep": read("floor-deep"),
    shutter: read("shutter"),
    "shutter-deep": read("shutter-deep"),
    marigold: read("marigold"),
    white,
    wood,
    linen: white.clone().lerp(wood, 0.3),
    stone: white.clone().multiplyScalar(0.7),
    /** The dark behind the slats. */
    gap: read("shutter-deep").multiplyScalar(0.3),
    straw: white.clone().lerp(wood, 0.55),
    /** The factory's machines. */
    sage: read("shutter").lerp(white, 0.2),
    /** The cut edge of the paper. */
    line: read("line"),
    "model-ground": read("model-ground"),
    leaf: read("model-leaf"),
    clay: read("floor").lerp(wood, 0.45),
  };
}

/** The two edges of a line of a given width, with square mitred corners like SVG. */
export function edges(line: Point[], width: number, closed: boolean): [Point[], Point[]] {
  const left: Point[] = [];
  const right: Point[] = [];
  const count = line.length;
  for (let i = 0; i < count; i++) {
    const here = line[i];
    const before = closed ? line[(i - 1 + count) % count] : line[Math.max(0, i - 1)];
    const after = closed ? line[(i + 1) % count] : line[Math.min(count - 1, i + 1)];
    const normal = (a: Point, b: Point): Point => {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    };
    const first = before === here ? normal(here, after) : normal(before, here);
    const second = after === here ? first : normal(here, after);
    const sum = [first[0] + second[0], first[1] + second[1]];
    const scale = width / (sum[0] * sum[0] + sum[1] * sum[1]);
    left.push([here[0] + sum[0] * scale, here[1] + sum[1] * scale]);
    right.push([here[0] - sum[0] * scale, here[1] - sum[1] * scale]);
  }
  return [left, right];
}

/**
 * Joins flat shapes into one, in drawing order. It is drawn without writing depth,
 * so later shapes cover earlier ones exactly as they do in the SVG.
 */
export function flatGeometry(shapes: Shape[], palette: Palette, y: number) {
  const positions: number[] = [];
  const colours: number[] = [];

  const triangle = (a: Point, b: Point, c: Point, colour: Color) => {
    // Every triangle must face up, whichever way round its shape was listed.
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0;
    for (const [x, z] of up ? [a, b, c] : [a, c, b]) {
      positions.push(x, y, z);
      colours.push(colour.r, colour.g, colour.b);
    }
  };

  for (const { lines, closed = false, fill, stroke, width = 0 } of shapes) {
    for (const line of lines) {
      if (fill) {
        for (let i = 1; i < line.length - 1; i++) {
          triangle(line[0], line[i], line[i + 1], palette[fill]);
        }
      }
      if (stroke) {
        const [left, right] = edges(line, width, closed);
        const last = closed ? line.length : line.length - 1;
        for (let i = 0; i < last; i++) {
          const next = (i + 1) % line.length;
          triangle(left[i], right[i], right[next], palette[stroke]);
          triangle(left[i], right[next], left[next], palette[stroke]);
        }
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3));
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  return geometry;
}
