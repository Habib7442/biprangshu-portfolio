/** What the shop and the factory share: three walls, a beam over the open front, a floor and the red band. */
import type { Rect } from "@/lib/house/plan";
import type { builder } from "./build";
import { frontLine as front } from "./lane-path";

export type Shell = {
  half: number;
  back: number;
  tall: number;
  wall: number;
  /** The open front ends under this beam. */
  beam: number;
};

export const bandTall = 0.3;
/** How far the band stands out from the wall. */
export const bandOut = 0.025;

export const shellWalls = ({ half, back, wall }: Shell): Rect[][] => [
  [{ x: -half, z: front, w: wall, d: back - front }],
  [{ x: half - wall, z: front, w: wall, d: back - front }],
  [{ x: -half, z: back - wall, w: half * 2, d: wall }],
];

export function buildShell(b: ReturnType<typeof builder>, { half, back, tall, wall, beam }: Shell) {
  const inner = half - wall;
  b.box(-half, -inner, 0, tall, front, back, "white");
  b.box(inner, half, 0, tall, front, back, "white");
  b.box(-inner, inner, 0, tall, back - wall, back, "white");
  b.box(-inner, inner, beam, tall, front, front + wall, "white");
  b.box(-inner, inner, 0, 0.03, front, back - wall, "wall");

  // The red band, on the outside only.
  const [t, band] = [bandOut, bandTall];
  b.box(-half - t, -half, 0, band, front - t, back + t, "floor");
  b.box(half, half + t, 0, band, front - t, back + t, "floor");
  b.box(-half, half, 0, band, back, back + t, "floor");
  b.box(-half, -inner, 0, band, front - t, front, "floor");
  b.box(inner, half, 0, band, front - t, front, "floor");
}
