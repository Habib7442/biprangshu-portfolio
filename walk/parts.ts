/**
 * The solid pieces of the house as plain data. Each piece is a box, cylinder or
 * ball with a colour, and rises from the floor together with its group.
 */
import {
  circle,
  frontDoorLeaf,
  insideDoorLeaves,
  type Point,
  type Token,
} from "@/lib/house/drawing";
import {
  furniture,
  heights,
  house,
  solidRects,
  step,
  wallRect,
  walls,
  type Furniture,
  type Rect,
} from "@/lib/house/plan";
import { timing } from "./shots";

export type PartShape = "box" | "cylinder" | "ball";

export type Part = Rect & {
  shape: PartShape;
  colour: Token;
  /** Bottom and top, in metres, once it stands. */
  y0: number;
  y1: number;
  start: number;
  each: number;
  /** Left out on the light level. */
  small?: boolean;
};

export type Cap = Rect & { colour: Token; start: number; each: number; shrinks?: boolean };

export type Shutter = {
  /** The hinge, and the direction the closed shutter runs from it. */
  x: number;
  z: number;
  along: { x: number; z: number };
  outward: { x: number; z: number };
  width: number;
  wallStart: number;
  start: number;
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
      parts.push({ ...rect, shape: "box", colour: "paper", y0: 0, y1: heights.wall, start, each });
      caps.push({ ...rect, colour: "neel", start, each });
    }
    for (const opening of wall.openings) {
      if (opening.kind !== "window") continue;
      const rect = wallRect(wall, opening.from, opening.to);
      const start = from + middle(rect) * spread;
      const common = { ...rect, shape: "box", colour: "paper", start, each } as const;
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
  colour: Token,
  shape?: PartShape,
];

/** Four legs, set in from the corners. */
function legs({ x, z, w, d }: Rect, top: number, thick: number, colour: Token): Block[] {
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
      return [[x, z, w, d, 0, h, "wall-soft"]];
    case "bed":
      return [
        [x, z, w, d, 0.06, 0.26, "neel"],
        [x + 0.04, z + 0.04, w - 0.06, d - 0.08, 0.26, 0.46, "paper"],
        [x + 0.72, z + 0.01, w - 0.7, d - 0.02, 0.3, h, "wall"],
        [x, z, 0.07, d, 0, 0.95, "neel"],
        [x + 0.14, z + 0.14, 0.42, 0.58, 0.46, 0.58, "wall"],
        [x + 0.14, z + d - 0.72, 0.42, 0.58, 0.46, 0.58, "wall"],
      ];
    case "bedside":
      return [
        [x, z, w, d, 0, h, "paper"],
        [x + 0.15, z + 0.15, 0.12, 0.12, h, h + 0.12, "neel", "cylinder"],
        [x + 0.09, z + 0.09, 0.24, 0.24, h + 0.12, h + 0.34, "marigold", "cylinder"],
      ];
    case "wardrobe":
      return [
        [x, z, w, d, 0, h, "wall-soft"],
        [x + w / 2 - 0.01, z - 0.012, 0.02, 0.02, 0.1, h - 0.1, "neel"],
      ];
    case "sofa":
      return [
        [x, z, w, d, 0.08, 0.36, "paper"],
        [x, z + d - 0.22, w, 0.22, 0.08, h, "paper"],
        [x, z, 0.19, d, 0.08, 0.56, "paper"],
        [x + w - 0.19, z, 0.19, d, 0.08, 0.56, "paper"],
        [x + 0.21, z + 0.02, w / 2 - 0.23, d - 0.28, 0.36, 0.48, "wall"],
        [x + w / 2 + 0.02, z + 0.02, w / 2 - 0.23, d - 0.28, 0.36, 0.48, "wall"],
      ];
    case "armchair":
      return [
        [x, z, w, d, 0.08, 0.36, "paper"],
        [x, z, 0.2, d, 0.08, h, "paper"],
        [x, z, w, 0.15, 0.08, 0.54, "paper"],
        [x, z + d - 0.15, w, 0.15, 0.08, 0.54, "paper"],
        [x + 0.22, z + 0.17, w - 0.24, d - 0.34, 0.36, 0.48, "wall"],
      ];
    case "low-table":
      return [[x, z, w, d, h - 0.07, h, "paper"], ...legs(item, h - 0.07, 0.07, "neel")];
    case "shelf":
      return [
        [x, z, w, 0.04, 0, h, "paper"],
        [x, z, 0.05, d, 0, h, "paper"],
        [x + w - 0.05, z, 0.05, d, 0, h, "paper"],
        ...[0.05, 0.52, 0.99, h - 0.05].map(
          (y) => [x, z, w, d, y, y + 0.05, "paper"] as Block,
        ),
        [x + 0.15, z + 0.08, 0.35, 0.2, 0.57, 0.85, "neel"],
        [x + 0.55, z + 0.08, 0.2, 0.2, 0.57, 0.78, "shutter"],
        [x + 1.1, z + 0.08, 0.45, 0.2, 1.04, 1.3, "floor"],
        [x + 0.2, z + 0.08, 0.3, 0.2, 1.04, 1.26, "wall"],
      ];
    case "plant":
      return [
        [x + 0.07, z + 0.07, w - 0.14, d - 0.14, 0, 0.36, "floor", "cylinder"],
        [x - 0.02, z + 0.02, 0.42, 0.42, 0.42, 0.95, "shutter", "ball"],
        [x + 0.16, z - 0.02, 0.38, 0.38, 0.5, 1.12, "shutter", "ball"],
        [x + 0.1, z + 0.18, 0.4, 0.4, 0.34, 0.8, "shutter-deep", "ball"],
      ];
    case "counter":
      return [
        [x, z, w, d, 0, h - 0.05, "paper"],
        [x, z - 0.03, w, d + 0.03, h - 0.05, h, "neel"],
        [x + 2.05, z + 0.13, 0.75, 0.34, h, h + 0.012, "wall"],
        [x + 0.75, z + 0.1, 0.7, 0.4, h, h + 0.03, "paper"],
        [x + 3.3, z + 0.18, 0.26, 0.26, h, h + 0.3, "floor", "cylinder"],
      ];
    case "dining-table":
      return [
        [x, z, w, d, h - 0.06, h, "paper", "cylinder"],
        [x + w / 2 - 0.06, z + d / 2 - 0.06, 0.12, 0.12, 0, h - 0.06, "neel", "cylinder"],
        [x + w / 2 - 0.27, z + d / 2 - 0.27, 0.54, 0.54, 0, 0.04, "neel", "cylinder"],
        [x + w / 2 - 0.09, z + d / 2 - 0.09, 0.18, 0.18, h, h + 0.14, "floor", "cylinder"],
        [x + w / 2 - 0.14, z + d / 2 - 0.14, 0.28, 0.28, h + 0.12, h + 0.4, "shutter", "ball"],
      ];
    case "chair": {
      const thin = 0.05;
      const back: Record<NonNullable<Furniture["back"]>, Rect> = {
        left: { x, z, w: thin, d },
        right: { x: x + w - thin, z, w: thin, d },
        top: { x, z, w, d: thin },
        bottom: { x, z: z + d - thin, w, d: thin },
      };
      const b = back[item.back ?? "left"];
      return [
        [x, z, w, d, 0.4, 0.46, "wall"],
        ...legs(item, 0.4, thin, "neel"),
        [b.x, b.z, b.w, b.d, 0.46, h, "neel"],
      ];
    }
    case "toilet":
      return [
        [x, z + 0.04, 0.42, d - 0.08, 0, h, "paper"],
        [x + w - 0.2, z, 0.2, d, 0, 0.8, "paper"],
        [x + 0.05, z + 0.09, 0.3, d - 0.18, h, h + 0.012, "wall"],
      ];
    case "basin":
      return [
        [x + 0.18, z + 0.12, 0.18, 0.18, 0, h - 0.14, "paper", "cylinder"],
        [x, z, w, d, h - 0.14, h, "paper"],
        [x + 0.07, z + 0.06, w - 0.14, d - 0.12, h, h + 0.012, "wall"],
      ];
    case "shower":
      return [
        [x, z, w, d, 0, h, "paper"],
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
      return { x, z, w, d, y0, y1, colour, shape, start, each, small };
    });
  });
}

function buildDoors(): Part[] {
  const { from, spread, each } = timing.walls;
  const leaf = (rect: Rect, colour: Token): Part => ({
    ...rect,
    shape: "box",
    colour,
    y0: 0,
    y1: heights.door,
    start: from + middle(rect) * spread,
    each,
  });
  const front = leaf(frontDoorLeaf, "marigold");
  return [
    front,
    {
      ...front,
      x: frontDoorLeaf.x - 0.05,
      z: frontDoorLeaf.z + frontDoorLeaf.d - 0.2,
      w: frontDoorLeaf.w + 0.1,
      d: 0.08,
      y0: 0.98,
      y1: 1.06,
      colour: "neel",
      small: true,
    },
    ...insideDoorLeaves.map((rect) => leaf(rect, "wall-soft")),
    { ...step, shape: "box", colour: "paper", y0: 0, y1: 0.16, start: from, each },
  ];
}

const built = buildWalls();
export const caps = built.caps;
export const shutters = built.shutters;
export const parts: Part[] = [...built.parts, ...buildDoors(), ...buildFurniture()];

const corners = ({ x, z, w, d }: Rect): Point[] => [
  [x, z],
  [x + w, z],
  [x + w, z + d],
  [x, z + d],
];

/** Where soft contact shadows belong. "side" is the side of the outline they fall on. */
export type Contact = { line: Point[]; side: "in" | "out" };

export const wallContacts: Contact[] = [
  { line: corners(house), side: "out" },
  { line: corners({ x: -1.625, z: -3.9, w: 6.525, d: 5.275 }), side: "in" },
  { line: corners({ x: -4.9, z: -3.9, w: 3.025, d: 4.275 }), side: "in" },
  { line: corners({ x: 2.375, z: 1.625, w: 2.525, d: 2.275 }), side: "in" },
  {
    line: [[-4.9, 0.625], [-1.875, 0.625], [-1.875, 1.625], [2.125, 1.625], [2.125, 3.9], [-4.9, 3.9]],
    side: "in",
  },
];

export const furnitureContacts: Contact[] = furniture
  .filter(({ kind }) => kind !== "rug")
  .map((item) => ({
    line: item.round
      ? circle(item.x + item.w / 2, item.z + item.d / 2, item.w / 2, 24)
      : corners(item),
    side: "out",
  }));
