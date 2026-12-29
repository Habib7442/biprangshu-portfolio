/**
 * The solid pieces of the house as plain data. Each piece is a box, cylinder or
 * ball with a colour, and rises from the floor together with its group.
 */
import { frontDoorLeaf, insideDoorLeaves } from "@/lib/house/drawing";
import {
  furniture,
  heights,
  house,
  solidRects,
  wallRect,
  walls,
  type Furniture,
  type Rect,
} from "@/lib/house/plan";
import { frontSteps, planter, pots } from "./outside";
import type { ModelColour } from "./flat";
import { timing } from "./shots";

export type PartShape = "box" | "rounded" | "cylinder" | "bush";

export type Part = Rect & {
  shape: PartShape;
  colour: ModelColour;
  /** Bottom and top, in metres, once it stands. */
  y0: number;
  y1: number;
  start: number;
  each: number;
  /** Pieces that shot 3 replaces with its own. */
  group?: "front-door" | "portrait-window";
  /** Which piece of furniture it belongs to. */
  item?: string;
  /** Left out on the light level. */
  small?: boolean;
};

export type Cap = Rect & { colour: ModelColour; start: number; each: number; shrinks?: boolean };

export type Shutter = {
  /** The hinge, and the direction the closed shutter runs from it. */
  x: number;
  z: number;
  along: { x: number; z: number };
  outward: { x: number; z: number };
  width: number;
  wallStart: number;
  start: number;
  group?: Part["group"];
};

const farthest = 10.2;
/** 0 at the front door, 1 in the farthest corner. */
export function fromDoor(x: number, z: number) {
  return Math.min(1, Math.hypot(x, z + 4.25) / farthest);
}
const middle = ({ x, z, w, d }: Rect) => fromDoor(x + w / 2, z + d / 2);

function buildWalls() {
  const parts: Part[] = [];
  const caps: Cap[] = [];
  const shutters: Shutter[] = [];
  const { from, spread, each } = timing.walls;

  for (const wall of walls) {
    for (const rect of solidRects(wall)) {
      const start = from + middle(rect) * spread;
      parts.push({ ...rect, shape: "box", colour: "white", y0: 0, y1: heights.wall, start, each });
      caps.push({ ...rect, colour: "neel", start, each });
    }
    for (const opening of wall.openings) {
      if (opening.kind !== "window") continue;
      const rect = wallRect(wall, opening.from, opening.to);
      const start = from + middle(rect) * spread;
      const group = wall.id === "right" ? ("portrait-window" as const) : undefined;
      const common = { ...rect, shape: "box", colour: "white", start, each, group } as const;
      parts.push(
        { ...common, y0: 0, y1: heights.sill },
        { ...common, y0: heights.windowTop, y1: heights.wall },
      );
      caps.push({
        ...wallRect(wall, opening.from, opening.to, 0.16),
        colour: "shutter",
        start,
        each,
        shrinks: true,
      });

      const side = Math.sign(wall.at);
      const face = wall.at + (side * wall.thickness) / 2;
      const width = (opening.to - opening.from) / 2;
      const outward = wall.axis === "x" ? { x: 0, z: side } : { x: side, z: 0 };
      for (const [hinge, sign] of [
        [opening.from, 1],
        [opening.to, -1],
      ] as const) {
        shutters.push({
          x: wall.axis === "x" ? hinge : face,
          z: wall.axis === "x" ? face : hinge,
          along: wall.axis === "x" ? { x: sign, z: 0 } : { x: 0, z: sign },
          outward,
          width,
          wallStart: start,
          start: timing.shutters.from + middle(rect) * timing.shutters.spread,
          group,
        });
      }
    }
  }
  return { parts, caps, shutters };
}

type Block = [
  x: number,
  z: number,
  w: number,
  d: number,
  y0: number,
  y1: number,
  colour: ModelColour,
  shape?: PartShape,
];

/** Four legs, set in from the corners. */
function legs({ x, z, w, d }: Rect, top: number, thick: number, colour: ModelColour): Block[] {
  const right = x + w - thick;
  const bottom = z + d - thick;
  return [[x, z], [right, z], [x, bottom], [right, bottom]].map(
    ([lx, lz]) => [lx, lz, thick, thick, 0, top, colour] as Block,
  );
}

function blocks(item: Furniture): Block[] {
  const { x, z, w, d, height: h } = item;
  switch (item.kind) {
    case "rug":
      return [[x, z, w, d, 0, h, "straw"]];
    case "bed":
      return [
        [x, z, w, d, 0.16, 0.32, "wood", "rounded"],
        ...legs(item, 0.16, 0.1, "wood"),
        [x + 0.06, z + 0.06, w - 0.12, d - 0.12, 0.32, 0.52, "linen", "rounded"],
        [x + 0.66, z + 0.02, w - 0.68, d - 0.04, 0.34, 0.57, "white", "rounded"],
        [x, z, 0.09, d, 0, 1, "wood", "rounded"],
        [x + 0.13, z + 0.16, 0.44, 0.58, 0.5, 0.66, "white", "rounded"],
        [x + 0.13, z + d - 0.74, 0.44, 0.58, 0.5, 0.66, "white", "rounded"],
      ];
    case "bedside":
      return [
        [x, z, w, d, 0, h, "wood"],
        [x + 0.13, z + 0.13, 0.16, 0.16, h, h + 0.26, "white", "cylinder"],
      ];
    case "wardrobe":
      return [
        [x, z, w, d, 0, h, "wood"],
        [x + 0.04, z - 0.02, w / 2 - 0.05, 0.03, 0.08, h - 0.05, "wood"],
        [x + w / 2 + 0.01, z - 0.02, w / 2 - 0.05, 0.03, 0.08, h - 0.05, "wood"],
      ];
    case "sofa":
      return [
        ...legs(item, 0.12, 0.08, "wood"),
        [x, z, w, d, 0.1, 0.34, "linen", "rounded"],
        [x + 0.1, z + d - 0.24, w - 0.2, 0.24, 0.12, h + 0.05, "linen", "rounded"],
        [x, z, 0.21, d, 0.1, 0.58, "linen", "rounded"],
        [x + w - 0.21, z, 0.21, d, 0.1, 0.58, "linen", "rounded"],
        [x + 0.22, z + 0.01, w / 2 - 0.23, d - 0.24, 0.32, 0.5, "white", "rounded"],
        [x + w / 2 + 0.01, z + 0.01, w / 2 - 0.23, d - 0.24, 0.32, 0.5, "white", "rounded"],
        [x + 0.24, z + d - 0.38, w / 2 - 0.26, 0.18, 0.46, h + 0.02, "white", "rounded"],
        [x + w / 2 + 0.02, z + d - 0.38, w / 2 - 0.26, 0.18, 0.46, h + 0.02, "white", "rounded"],
      ];
    case "armchair":
      return [
        ...legs(item, 0.12, 0.08, "wood"),
        [x, z, w, d, 0.1, 0.34, "linen", "rounded"],
        [x, z + 0.06, 0.22, d - 0.12, 0.12, h + 0.05, "linen", "rounded"],
        [x, z, w, 0.17, 0.1, 0.56, "linen", "rounded"],
        [x, z + d - 0.17, w, 0.17, 0.1, 0.56, "linen", "rounded"],
        [x + 0.2, z + 0.18, w - 0.21, d - 0.36, 0.32, 0.5, "white", "rounded"],
      ];
    case "low-table":
      return [
        [x, z, w, d, h - 0.09, h, "wood", "rounded"],
        ...legs({ x: x + 0.05, z: z + 0.05, w: w - 0.1, d: d - 0.1 }, h - 0.08, 0.08, "wood"),
      ];
    case "shelf":
      return [
        [x, z, w, 0.04, 0, h, "wood"],
        [x, z, 0.06, d, 0, h, "wood"],
        [x + w - 0.06, z, 0.06, d, 0, h, "wood"],
        ...[0.05, 0.52, 0.99, h - 0.06].map(
          (y) => [x, z, w, d, y, y + 0.06, "wood"] as Block,
        ),
        [x + 0.15, z + 0.08, 0.35, 0.2, 0.58, 0.86, "neel"],
        [x + 0.55, z + 0.08, 0.2, 0.2, 0.58, 0.8, "shutter"],
        [x + 1.1, z + 0.08, 0.45, 0.2, 1.05, 1.3, "marigold"],
        [x + 0.2, z + 0.08, 0.3, 0.2, 1.05, 1.27, "wall"],
        [x + 0.25, z + 0.06, 0.24, 0.24, h, h + 0.2, "white", "cylinder"],
        [x + 0.1, z - 0.09, 0.54, 0.54, h + 0.14, h + 0.62, "leaf", "bush"],
      ];
    case "plant":
      return [
        [x + 0.05, z + 0.05, w - 0.1, d - 0.1, 0, 0.42, "clay", "cylinder"],
        [x - 0.22, z - 0.22, w + 0.44, d + 0.44, 0.34, 1.35, "leaf", "bush"],
      ];
    case "counter":
      return [
        [x, z, w, d, 0, h - 0.06, "wood"],
        [x, z - 0.04, w, d + 0.04, h - 0.06, h, "neel-deep"],
        [x + 2.05, z + 0.13, 0.75, 0.34, h, h + 0.012, "wall"],
        [x + 2.4, z + 0.47, 0.05, 0.05, h, h + 0.24, "white"],
        [x + 0.75, z + 0.1, 0.7, 0.4, h, h + 0.03, "white"],
        ...[0.83, 1.15].flatMap((dx) =>
          [0.14, 0.33].map(
            (dz) => [x + dx, z + dz, 0.15, 0.15, h + 0.03, h + 0.045, "neel-deep", "cylinder"] as Block,
          ),
        ),
        [x + 3.25, z + 0.16, 0.32, 0.32, h, h + 0.3, "clay", "cylinder"],
        ...[0.02, 0.98, 1.94, 2.9].map(
          (dx) => [x + dx, z - 0.02, 0.92, 0.03, 0.1, h - 0.12, dx > 1.9 ? "linen" : "wood"] as Block,
        ),
      ];
    case "dining-table":
      return [
        [x, z, w, d, h - 0.07, h, "wood", "cylinder"],
        [x + w / 2 - 0.07, z + d / 2 - 0.07, 0.14, 0.14, 0, h - 0.06, "wood", "cylinder"],
        [x + w / 2 - 0.27, z + d / 2 - 0.27, 0.54, 0.54, 0, 0.05, "wood", "cylinder"],
        [x + w / 2 - 0.1, z + d / 2 - 0.1, 0.2, 0.2, h, h + 0.17, "white", "cylinder"],
        [x + w / 2 - 0.24, z + d / 2 - 0.24, 0.48, 0.48, h + 0.12, h + 0.55, "leaf", "bush"],
      ];
    case "chair": {
      const thin = 0.06;
      const back: Record<NonNullable<Furniture["back"]>, Rect> = {
        left: { x, z, w: thin, d },
        right: { x: x + w - thin, z, w: thin, d },
        top: { x, z, w, d: thin },
        bottom: { x, z: z + d - thin, w, d: thin },
      };
      const b = back[item.back ?? "left"];
      const wide = b.w > b.d;
      return [
        [x, z, w, d, 0.4, 0.47, "wood", "rounded"],
        ...legs(item, 0.42, thin, "wood"),
        [b.x, b.z, wide ? thin : b.w, wide ? b.d : thin, 0.45, h, "wood"],
        [wide ? b.x + b.w - thin : b.x, wide ? b.z : b.z + b.d - thin, wide ? thin : b.w, wide ? b.d : thin, 0.45, h, "wood"],
        [b.x, b.z, b.w, b.d, h - 0.2, h, "wood", "rounded"],
      ];
    }
    case "toilet":
      return [
        [x, z + 0.04, 0.44, d - 0.08, 0, h, "white", "rounded"],
        [x + w - 0.2, z, 0.2, d, 0, 0.8, "white", "rounded"],
        [x + 0.07, z + 0.1, 0.28, d - 0.2, h, h + 0.012, "wall"],
      ];
    case "basin":
      return [
        [x + 0.18, z + 0.12, 0.18, 0.18, 0, h - 0.14, "white", "cylinder"],
        [x, z, w, d, h - 0.14, h, "white", "rounded"],
        [x + 0.07, z + 0.06, w - 0.14, d - 0.12, h, h + 0.012, "wall"],
      ];
    case "shower":
      return [
        [x, z, w, d, 0, h, "white"],
        [x + w - 0.06, z + d / 2, 0.04, 0.04, 0, 2, "neel"],
        [x + w - 0.24, z + d / 2 - 0.09, 0.2, 0.2, 2, 2.05, "neel", "cylinder"],
      ];
  }
}

/** Big pieces first, small ones last. */
const order: Record<Furniture["kind"], number> = {
  rug: 0,
  bed: 0.05,
  counter: 0.15,
  sofa: 0.2,
  wardrobe: 0.3,
  shelf: 0.4,
  armchair: 0.5,
  "dining-table": 0.55,
  "low-table": 0.65,
  shower: 0.7,
  toilet: 0.75,
  chair: 0.8,
  basin: 0.85,
  bedside: 0.95,
  plant: 1,
};

function buildFurniture(): Part[] {
  const { from, spread, each } = timing.furniture;
  return furniture.flatMap((item, i) => {
    const wobble = item.kind === "chair" ? (i % 4) * 0.012 : 0;
    const start = from + order[item.kind] * spread + wobble;
    return blocks(item).map(([x, z, w, d, y0, y1, colour, shape = "box"]): Part => {
      const small = Math.max(w, d) < 0.36 && item.kind !== "chair";
      return { x, z, w, d, y0, y1, colour, shape, start, each, small, item: item.id };
    });
  });
}

function buildDoors(): Part[] {
  const { from, spread, each } = timing.walls;
  const leaf = (rect: Rect, colour: ModelColour): Part => ({
    ...rect,
    shape: "box",
    colour,
    y0: 0,
    y1: heights.door,
    start: from + middle(rect) * spread,
    each,
  });
  const front = { ...leaf(frontDoorLeaf, "marigold"), group: "front-door" as const };
  return [
    front,
    // Four raised panels and a knob on each side of the leaf.
    ...[-1, 1].flatMap((side) => {
      const { x, z, w, d } = frontDoorLeaf;
      const panel = (from: number, to: number, y0: number, y1: number): Part => ({
        ...front,
        x: side < 0 ? x - 0.02 : x + w,
        w: 0.02,
        z: z + d * from,
        d: d * (to - from),
        y0,
        y1,
      });
      return [
        panel(0.1, 0.46, 0.2, 0.9),
        panel(0.54, 0.9, 0.2, 0.9),
        panel(0.1, 0.46, 1.15, 1.95),
        panel(0.54, 0.9, 1.15, 1.95),
        {
          ...front,
          shape: "cylinder" as const,
          colour: "neel-deep" as const,
          x: side < 0 ? x - 0.09 : x + w + 0.01,
          w: 0.08,
          z: z + d * 0.93,
          d: 0.08,
          y0: 0.96,
          y1: 1.06,
        },
      ];
    }),
    ...insideDoorLeaves.map((rect) => leaf(rect, "white")),
    ...frontSteps.map(
      ({ height, ...rect }): Part => ({
        ...rect,
        shape: "box",
        colour: "stone",
        y0: 0,
        y1: height,
        start: from + 0.1,
        each,
      }),
    ),
  ];
}

/** Pots beside the steps and a planter under the front window. */
function buildOutside(): Part[] {
  const { from, spread, each } = timing.furniture;
  const start = from + spread;
  const part = (rect: Rect, y0: number, y1: number, colour: ModelColour, shape: PartShape): Part => ({
    ...rect,
    y0,
    y1,
    colour,
    shape,
    start,
    each,
  });
  const around = ({ x, z, w, d }: Rect, by: number): Rect => ({
    x: x - by,
    z: z - by,
    w: w + by * 2,
    d: d + by * 2,
  });
  const bushes = 4;
  const wide = planter.w / bushes;
  return [
    ...pots.flatMap(({ height, ...rect }, i) => [
      part(rect, 0, height, i ? "stone" : "clay", "cylinder"),
      part(around(rect, 0.03), height - 0.1, height, i ? "stone" : "clay", "cylinder"),
      part(around(rect, rect.w * 0.55), height - 0.04, height + rect.w * 2.1, "leaf", "bush"),
    ]),
    part(planter, 0, 0.36, "stone", "box"),
    part(around(planter, -0.06), 0.3, 0.37, "shutter-deep", "box"),
    ...Array.from({ length: bushes }, (_, i) =>
      part(
        { x: planter.x + i * wide - 0.08, z: planter.z - 0.12, w: wide + 0.16, d: planter.d + 0.24 },
        0.32,
        0.86 + (i % 2) * 0.12,
        "leaf",
        "bush",
      ),
    ),
  ];
}

/** A thin red band round the outside walls, as on many houses here. It comes up with the walls. */
function buildBand(): Part[] {
  const { x, z, w, d } = house;
  const t = 0.025;
  const door = 0.85;
  const { from, spread, each } = timing.walls;
  const rects: Rect[] = [
    { x: x - t, z: z - t, w: w / 2 - door + t, d: t },
    { x: door, z: z - t, w: w / 2 - door + t, d: t },
    { x: x - t, z: z + d, w: w + t * 2, d: t },
    { x: x - t, z, w: t, d },
    { x: x + w, z, w: t, d },
  ];
  return rects.map((rect) => ({
    ...rect,
    shape: "box",
    colour: "floor",
    y0: 0,
    y1: 0.3,
    start: from + middle(rect) * spread,
    each,
  }));
}

const built = buildWalls();
export const caps = built.caps;
export const shutters = built.shutters;
export const parts: Part[] = [...built.parts, ...buildBand(), ...buildDoors(), ...buildFurniture(), ...buildOutside()];
