/** The empty plot of shot 4: a dashed boundary, our own floor plan in white lines, and a measuring tape. */
import { houseShapes, type Point, type Shape } from "@/lib/house/drawing";
import { builder } from "./build";
import type { Palette } from "./flat";
import { frontLine } from "./lane-path";
import type { Blocker } from "./stored";

const edge = { x: 4.9, z0: frontLine, z1: 5.7 };
/** The plan is smaller than the house, and stands back to leave room for the tape in front. */
const plan = { size: 0.72, z: 1.35 };

export function boundary(): Shape[] {
  const [long, gap] = [0.55, 0.38];
  const { x, z0, z1 } = edge;
  const corners: Point[] = [[-x, z0], [x, z0], [x, z1], [-x, z1]];
  return corners.flatMap(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4];
    const whole = Math.hypot(bx - ax, bz - az);
    const count = Math.round((whole + gap) / (long + gap));
    const step = (whole + gap) / count;
    const at = (d: number): Point => [ax + ((bx - ax) * d) / whole, az + ((bz - az) * d) / whole];
    return Array.from({ length: count }, (_, k): Shape => ({
      id: "dash", lines: [[at(k * step), at(k * step + step - gap)]], stroke: "paper", width: 0.13, layer: "base",
    }));
  });
}

/** A rectangle as one line along its middle, in short steps, so it can be drawn from end to end. */
function along(corners: Point[]) {
  const [[x0, z0], , [x1, z1]] = corners;
  const [w, d] = [x1 - x0, z1 - z0];
  const count = Math.ceil(Math.max(w, d) / 0.35);
  const line = Array.from({ length: count + 1 }, (_, i): Point =>
    w > d ? [x0 + (w * i) / count, z0 + d / 2] : [x0 + w / 2, z0 + (d * i) / count],
  );
  return { line, width: Math.min(w, d) };
}

/** Our own house from above, taken from the drawing on the page: walls and windows first, then the doors. */
export function outline(): Shape[] {
  const place = ([x, z]: Point): Point => [x * plan.size, z * plan.size + plan.z];
  const white = (id: string, line: Point[], width: number): Shape => ({
    id, lines: [line.map(place)], stroke: "paper", width: Math.max(width * plan.size, 0.07), layer: "base",
  });
  const only = (names: RegExp) => houseShapes.filter(({ id }) => names.test(id));
  return [
    ...only(/^(wall|window)-/).map(({ id, lines }) => {
      const { line, width } = along(lines[0]);
      // A window is a thin line between two thick ones.
      return white(id, line, id.startsWith("window") ? 0.1 : width);
    }),
    ...only(/^(leaf-|front-door)/).map(({ id, lines }) => white(id, along(lines[0]).line, 0.1)),
    ...only(/-swing$/).map(({ id, lines }) => white(id, lines[0], 0.05)),
  ];
}

const tapeAt = { x: 3.1, z: -3.3, wide: 1, tall: 0.9, deep: 0.5 };
export const plotItems: Blocker[] = [
  { x: tapeAt.x, z: tapeAt.z - tapeAt.deep / 2, w: tapeAt.wide, d: tapeAt.deep, tall: tapeAt.tall },
];

/** Lies just inside the front boundary, pulled out along it. */
export function tape(palette: Palette) {
  const b = builder(palette);
  const { x, z, wide, tall, deep } = tapeAt;
  const bend = 0.3;
  const round = (cx: number, cy: number, radius: number, from: number, to: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = (from + ((to - from) * i) / steps) * Math.PI;
      return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius] as const;
    });
  b.slab(
    [[x, 0], [x + wide, 0], ...round(x + wide - bend, tall - bend, bend, 0, 0.5, 6), ...round(x + bend, tall - bend, bend, 0.5, 1, 6)],
    z - deep / 2, z + deep / 2, "marigold",
  );
  b.slab(round(x + wide / 2, tall / 2, 0.25, 0, 2, 24).slice(1), z - deep / 2 - 0.02, z - deep / 2, "neel");
  // The blade, a mark every half metre, and the hook at its end.
  const [end, half] = [-0.6, 0.15];
  b.box(end, x, 0.02, 0.05, z - half, z + half, "marigold");
  for (let at = end + 0.5; at < x - 0.1; at += 0.5) b.box(at, at + 0.05, 0.05, 0.056, z - half, z + 0.02, "neel");
  b.box(end - 0.05, end, 0, 0.12, z - half, z + half, "neel");
  return b.done();
}
