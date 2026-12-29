/**
 * Every shape of the flat plan and the compass, made from plan.ts. The SVG on the
 * page and the first 3D frame both use this list, so they are the same drawing.
 */
import { furniture, house, rooms, solidRects, step, wallRect, walls, type Furniture, type Rect } from "./plan";

export type Token =
  | "neel"
  | "neel-deep"
  | "wall"
  | "wall-soft"
  | "paper"
  | "floor"
  | "floor-deep"
  | "shutter"
  | "shutter-deep"
  | "marigold";

export type Point = readonly [x: number, z: number];

export type Shape = {
  id: string;
  /** Filled shapes must be convex, so the 3D version can fill them simply. */
  lines: Point[][];
  closed?: boolean;
  fill?: Token;
  stroke?: Token;
  width?: number;
  /** "top" lies over the living room tiles; "late" shapes draw second in the intro. */
  layer: "base" | "top";
  late?: boolean;
};

/** The living room floor and its square tiles, laid from the front left corner. */
export const livingTiles = { x: -1.625, z: -3.9, w: 6.525, d: 5.275, size: 6.525 / 13 };
const bathTiles = { x: 2.375, z: 1.625, w: 2.525, d: 2.275, size: 2.525 / 6 };

/** The compass: a white disc with a soft blue circle that the house just fits inside. */
export const compass = { inner: 7, disc: 7 / 0.81, letters: (7 / 0.81) * 0.905 };

function corners({ x, z, w, d }: Rect): Point[] {
  return [
    [x, z],
    [x + w, z],
    [x + w, z + d],
    [x, z + d],
  ];
}

export function circle(cx: number, cz: number, radius: number, steps = 64): Point[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [cx + Math.sin(a) * radius, cz - Math.cos(a) * radius] as const;
  });
}

function arc(cx: number, cz: number, radius: number, from: number, to: number): Point[] {
  const steps = 24;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [cx + Math.cos(a) * radius, cz + Math.sin(a) * radius] as const;
  });
}

function grid({ x, z, w, d, size }: typeof livingTiles): Point[][] {
  const lines: Point[][] = [];
  for (let at = 0; at < w + 0.001; at += size) lines.push([[x + at, z], [x + at, z + d]]);
  for (let at = 0; at < d + 0.001; at += size) lines.push([[x, z + at], [x + w, z + at]]);
  return lines;
}

const floorColours = { living: "floor", bedroom: "wall-soft", bathroom: "wall", kitchen: "paper" } as const;
const furnitureLine = 0.07;

function item(id: string, rect: Rect, fill: Token = "paper", round = false): Shape {
  return {
    id,
    lines: [round ? circle(rect.x + rect.w / 2, rect.z + rect.d / 2, rect.w / 2) : corners(rect)],
    closed: true,
    fill,
    stroke: "neel",
    width: furnitureLine,
    layer: "top",
    late: true,
  };
}

/** A few lines inside the larger pieces, so they can be recognised from above. */
function details({ id, kind, x, z, w, d }: Furniture): Shape[] {
  switch (kind) {
    case "bed":
      return [
        item(`${id}-cover`, { x: x + 0.72, z, w: w - 0.72, d }, "wall"),
        item(`${id}-pillow-1`, { x: x + 0.14, z: z + 0.14, w: 0.42, d: 0.58 }, "wall"),
        item(`${id}-pillow-2`, { x: x + 0.14, z: z + d - 0.72, w: 0.42, d: 0.58 }, "wall"),
      ];
    case "sofa":
      return [
        item(`${id}-seat-1`, { x: x + 0.2, z, w: w / 2 - 0.2, d: d - 0.25 }),
        item(`${id}-seat-2`, { x: x + w / 2, z, w: w / 2 - 0.2, d: d - 0.25 }),
      ];
    case "armchair":
      return [item(`${id}-seat`, { x: x + 0.22, z: z + 0.17, w: w - 0.22, d: d - 0.34 })];
    case "counter":
      return [
        item(`${id}-sink`, { x: x + 2.05, z: z + 0.13, w: 0.75, d: 0.34 }, "wall"),
        item(`${id}-hob`, { x: x + 0.75, z: z + 0.1, w: 0.7, d: 0.4 }),
      ];
    default:
      return [];
  }
}

const doorWidth = 0.1;

/** Where the open front door stands: hinged on the left, turned into the living room. */
export const frontDoorLeaf: Rect = { x: -0.85, z: -3.9, w: doorWidth, d: 1.7 };
/** The open inside doors, each standing at a right angle to its wall. */
export const insideDoorLeaves: Rect[] = [
  { x: -3.275, z: -1.4, w: 1.4, d: 0.06 },
  { x: 2.375, z: 2.1, w: 1.2, d: 0.06 },
];

const half = Math.PI / 2;

function buildHouse(): Shape[] {
  const shapes: Shape[] = [
    { id: "base", lines: [corners(house)], closed: true, fill: "paper", layer: "base" },
    {
      id: "step",
      lines: [corners(step)],
      closed: true,
      fill: "paper",
      stroke: "neel",
      width: 0.06,
      layer: "base",
    },
  ];
  for (const room of rooms) {
    room.floors.forEach((floor, i) =>
      shapes.push({
        id: `floor-${room.id}-${i}`,
        lines: [corners(floor)],
        closed: true,
        fill: floorColours[room.id],
        layer: "base",
      }),
    );
  }
  shapes.push(
    { id: "living-tiles", lines: grid(livingTiles), stroke: "floor-deep", width: 0.03, layer: "base" },
    { id: "bath-tiles", lines: grid(bathTiles), stroke: "paper", width: 0.035, layer: "base" },
  );

  for (const piece of furniture) {
    const fill = piece.kind === "rug" ? "wall-soft" : "paper";
    shapes.push(item(piece.id, piece, fill, piece.round), ...details(piece));
  }

  insideDoorLeaves.forEach((leaf, i) => shapes.push(item(`leaf-${i}`, leaf)));
  shapes.push(
    {
      id: "bedroom-swing",
      lines: [arc(-1.875, -1.4, 1.4, Math.PI, half)],
      stroke: "neel",
      width: 0.04,
      layer: "top",
      late: true,
    },
    {
      id: "bathroom-swing",
      lines: [arc(2.375, 2.1, 1.2, 0, half)],
      stroke: "neel",
      width: 0.04,
      layer: "top",
      late: true,
    },
    {
      id: "front-swing",
      lines: [arc(-0.85, -3.9, 1.7, half, 0)],
      stroke: "marigold",
      width: 0.06,
      layer: "top",
      late: true,
    },
    {
      id: "front-door",
      lines: [corners(frontDoorLeaf)],
      closed: true,
      fill: "marigold",
      stroke: "marigold",
      width: 0.06,
      layer: "top",
    },
    {
      id: "arrow",
      lines: [[[0, -6.15], [0.5, -5.35], [-0.5, -5.35]]],
      closed: true,
      fill: "marigold",
      stroke: "neel",
      width: 0.06,
      layer: "top",
    },
  );

  for (const wall of walls) {
    solidRects(wall).forEach((rect, i) =>
      shapes.push({
        id: `wall-${wall.id}-${i}`,
        lines: [corners(rect)],
        closed: true,
        fill: "neel",
        stroke: "neel",
        width: 0.02,
        layer: "top",
      }),
    );
    for (const opening of wall.openings) {
      if (opening.kind !== "window") continue;
      // White behind the shutter, because a coloured floor runs under the wall.
      shapes.push(
        {
          id: `opening-${wall.id}-${opening.from}`,
          lines: [corners(wallRect(wall, opening.from, opening.to))],
          closed: true,
          fill: "paper",
          stroke: "paper",
          width: 0.04,
          layer: "top",
        },
        {
          id: `window-${wall.id}-${opening.from}`,
          lines: [corners(wallRect(wall, opening.from, opening.to, 0.16))],
          closed: true,
          fill: "shutter",
          stroke: "shutter",
          width: 0.02,
          layer: "top",
        },
      );
    }
  }
  return shapes;
}

function buildCompass(): Shape[] {
  const ticks: Point[][] = [];
  for (let corner = 0; corner < 8; corner++) {
    for (const [offset, length] of [
      [15, 0.3],
      [22.5, 0.5],
      [30, 0.3],
    ] as const) {
      const a = ((corner * 45 + offset) * Math.PI) / 180;
      const outer = compass.disc - 0.22;
      ticks.push([
        [Math.sin(a) * outer, -Math.cos(a) * outer],
        [Math.sin(a) * (outer - length), -Math.cos(a) * (outer - length)],
      ]);
    }
  }
  return [
    { id: "disc", lines: [circle(0, 0, compass.disc, 128)], closed: true, fill: "paper", layer: "base" },
    { id: "inner", lines: [circle(0, 0, compass.inner, 128)], closed: true, fill: "wall-soft", layer: "base" },
    { id: "ticks", lines: ticks, stroke: "neel", width: 0.06, layer: "base" },
  ];
}

/** What stays on the ground when the disc has faded. Only the 3D walk uses it. */
export function ringShapes(): Shape[] {
  const at = 7.1;
  const marks = [0, 1, 2, 3].map((quarter): Point[] => {
    const a = quarter * half;
    const point = (out: number, side: number): Point => [
      Math.sin(a) * out + Math.cos(a) * side,
      -Math.cos(a) * out + Math.sin(a) * side,
    ];
    return [point(at + 0.55, 0), point(at, 0.15), point(at - 0.55, 0), point(at, -0.15)];
  });
  return [
    { id: "ring", lines: [circle(0, 0, at, 128)], closed: true, stroke: "paper", width: 0.07, layer: "base" },
    { id: "marks", lines: marks, closed: true, fill: "paper", layer: "base" },
  ];
}

export const houseShapes = buildHouse();
export const compassShapes = buildCompass();
