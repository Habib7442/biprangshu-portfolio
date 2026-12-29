/** The shop of shot 4. Its top is open like the house's, so the shelves can be seen from above. */
import type { Rect } from "@/lib/house/plan";
import { builder } from "./build";
import type { ModelColour, Palette } from "./flat";
import { frontLine as front } from "./lane-path";

const half = 3.6;
const back = 1.95;
const tall = 3.05;
const wall = 0.32;
/** The open front ends under this beam. */
const beam = 2.5;
const counter = { x0: -1.35, x1: 2.75, z0: front + 0.85, z1: front + 1.5, tall: 0.95 };
const shelves = { x: 2.95, deep: 0.46, rows: [0.12, 0.76, 1.4, 2.04] };

export const shopHeight = tall;
export const shopWalls: Rect[][] = [
  [{ x: -half, z: front, w: wall, d: back - front }],
  [{ x: half - wall, z: front, w: wall, d: back - front }],
  [{ x: -half, z: back - wall, w: half * 2, d: wall }],
];
export const shopItems: Rect[] = [
  { x: counter.x0, z: counter.z0, w: counter.x1 - counter.x0, d: counter.z1 - counter.z0 },
  { x: -shelves.x, z: back - wall - shelves.deep, w: shelves.x * 2, d: shelves.deep },
  { x: -half, z: front - 0.6, w: half * 2, d: 0.6 },
];

export function shop(palette: Palette) {
  const b = builder(palette);
  const inner = half - wall;
  b.box(-half, -inner, 0, tall, front, back, "white");
  b.box(inner, half, 0, tall, front, back, "white");
  b.box(-inner, inner, 0, tall, back - wall, back, "white");
  b.box(-inner, inner, beam, tall, front, front + wall, "white");

  // Blue wall tops, a hair wider than the wall, as on the house.
  const [a, top] = [0.008, tall + 0.012];
  b.box(-half - a, half + a, tall, top, front - a, front + wall + a, "neel");
  b.box(-half - a, half + a, tall, top, back - wall - a, back + a, "neel");
  b.box(-half - a, -inner + a, tall, top, front + wall, back - wall, "neel");
  b.box(inner - a, half + a, tall, top, front + wall, back - wall, "neel");

  // The red band, on the outside only.
  const [t, band] = [0.025, 0.3];
  b.box(-half - t, -half, 0, band, front - t, back + t, "floor");
  b.box(half, half + t, 0, band, front - t, back + t, "floor");
  b.box(-half, half, 0, band, back, back + t, "floor");
  b.box(-half, -inner, 0, band, front - t, front, "floor");
  b.box(inner, half, 0, band, front - t, front, "floor");

  // Pale blue floor and one wide step.
  b.box(-inner, inner, 0, 0.03, front, back - wall, "wall");
  b.box(-half, half, 0, 0.12, front - 0.6, front - t, "stone");

  // The counter leaves a way in beside it.
  const { x0, x1, z0, z1 } = counter;
  b.box(x0, x1, 0, counter.tall - 0.08, z0, z1, "wood");
  b.box(x0 - 0.08, x1 + 0.08, counter.tall - 0.08, counter.tall, z0 - 0.09, z1 + 0.06, "wood");
  const panels = 4;
  const wide = (x1 - x0) / panels;
  for (let i = 0; i < panels; i++) {
    b.box(x0 + i * wide + 0.08, x0 + (i + 1) * wide - 0.08, 0.12, counter.tall - 0.18, z0 - 0.035, z0, "wood");
  }
  // The cash box.
  b.box(1.75, 2.3, counter.tall, counter.tall + 0.3, z0 + 0.14, z1 - 0.1, "neel");

  // Shelves on the back wall.
  const [s1, s0] = [back - wall, back - wall - shelves.deep];
  const high = 2.62;
  b.box(-shelves.x, shelves.x, 0, high, s1 - 0.04, s1, "wood");
  for (const x of [-shelves.x, -1.02, 0.94, shelves.x - 0.08]) b.box(x, x + 0.08, 0, high, s0, s1 - 0.04, "wood");
  for (const y of [...shelves.rows, high]) b.box(-shelves.x, shelves.x, y - 0.07, y, s0, s1 - 0.04, "wood");
  // A few plain boxes: shelf, from, width, height, colour.
  const goods: [number, number, number, number, ModelColour][] = [
    [3, -2.7, 0.62, 0.36, "neel"], [3, -1.95, 0.5, 0.26, "white"], [3, -0.7, 0.8, 0.34, "floor"], [3, 1.2, 0.5, 0.28, "white"], [3, 1.85, 0.7, 0.38, "neel"],
    [2, -2.65, 0.8, 0.3, "white"], [2, -0.75, 0.5, 0.42, "neel"], [2, -0.1, 0.62, 0.3, "white"], [2, 1.25, 0.95, 0.36, "floor"],
    [1, -2.6, 0.55, 0.42, "floor"], [1, -1.9, 0.6, 0.32, "neel"], [1, -0.6, 0.95, 0.36, "white"], [1, 1.3, 0.6, 0.42, "neel"], [1, 2.05, 0.5, 0.3, "white"],
  ];
  for (const [row, x, w, h, colour] of goods) {
    b.box(x, x + w, shelves.rows[row], shelves.rows[row] + h, s0 + 0.05, s1 - 0.08, colour);
  }
  return b.done();
}

const stripes = 11;
const cloth = { half: half - 0.06, thick: 0.045 };
export const awningAt = { y: 2.92, z: front, slope: 0.4, out: 1.35 };
const stripe = (i: number) => {
  const wide = (cloth.half * 2) / stripes;
  return { x0: -cloth.half + i * wide, wide, colour: (i % 2 ? "white" : "shutter") as ModelColour };
};

/** Lies along its slope from z = 0 towards the lane, so making it shorter rolls it up. */
export function awning(palette: Palette) {
  const b = builder(palette);
  for (let i = 0; i < stripes; i++) {
    const { x0, wide, colour } = stripe(i);
    b.box(x0, x0 + wide, 0, cloth.thick, -1, 0, colour);
  }
  return b.done();
}

/** The hanging edge, one round scallop for each stripe. */
export function scallops(palette: Palette) {
  const b = builder(palette);
  for (let i = 0; i < stripes; i++) {
    const { x0, wide, colour } = stripe(i);
    const steps = 10;
    const round = Array.from({ length: steps + 1 }, (_, k) => {
      const a = Math.PI + (k / steps) * Math.PI;
      return [x0 + wide / 2 + (Math.cos(a) * wide) / 2, -0.12 + Math.sin(a) * 0.19] as const;
    });
    b.slab([[x0 + wide, cloth.thick], [x0, cloth.thick], ...round], -0.04, 0.005, colour);
  }
  return b.done();
}
