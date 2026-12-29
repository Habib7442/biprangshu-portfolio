/**
 * The one set of house measurements (docs/EXPERIENCE.md section 4).
 * The 2D drawing and the 3D house both read this file, so they always line up.
 *
 * Metres. 0,0 is the centre. x runs left to right and z top to bottom on the
 * drawing, with the front door on the top edge, so an unturned plan faces north.
 */

/** x and z are the top left corner; w runs along x and d along z. */
export type Rect = { x: number; z: number; w: number; d: number };

export type Opening = {
  kind: "window" | "door" | "gap" | "front-door";
  from: number;
  to: number;
};

export type Wall = {
  id: string;
  /** The axis the wall runs along. */
  axis: "x" | "z";
  /** Where the wall's centre line sits on the other axis. */
  at: number;
  from: number;
  to: number;
  thickness: number;
  openings: Opening[];
};

export const heights = { wall: 2.7, door: 2.1, sill: 0.9, windowTop: 2.1 };

const outer = 0.35;
const inner = 0.25;
const halfWidth = 5.25;
const halfDepth = 4.25;

export const house: Rect = {
  x: -halfWidth,
  z: -halfDepth,
  w: halfWidth * 2,
  d: halfDepth * 2,
};

const frontAt = -halfDepth + outer / 2;
const backAt = halfDepth - outer / 2;
const sideAt = halfWidth - outer / 2;
// The side walls stop where the front and back walls begin.
const sideEnd = halfDepth - outer;

export const walls: Wall[] = [
  {
    id: "front",
    axis: "x",
    at: frontAt,
    from: -halfWidth,
    to: halfWidth,
    thickness: outer,
    openings: [
      { kind: "window", from: -4.3, to: -2.7 },
      { kind: "front-door", from: -0.85, to: 0.85 },
    ],
  },
  {
    id: "back",
    axis: "x",
    at: backAt,
    from: -halfWidth,
    to: halfWidth,
    thickness: outer,
    openings: [
      { kind: "window", from: -3.0, to: -1.2 },
      { kind: "window", from: 3.3, to: 4.3 },
    ],
  },
  {
    id: "left",
    axis: "z",
    at: -sideAt,
    from: -sideEnd,
    to: sideEnd,
    thickness: outer,
    openings: [
      { kind: "window", from: -3.0, to: -1.3 },
      { kind: "window", from: 1.6, to: 3.0 },
    ],
  },
  {
    id: "right",
    axis: "z",
    at: sideAt,
    from: -sideEnd,
    to: sideEnd,
    thickness: outer,
    openings: [{ kind: "window", from: -2.4, to: -0.4 }],
  },
  {
    id: "bedroom-living",
    axis: "z",
    at: -1.75,
    from: -sideEnd,
    to: 1.5 + inner / 2,
    thickness: inner,
    openings: [{ kind: "door", from: -1.4, to: 0 }],
  },
  {
    id: "bedroom-kitchen",
    axis: "x",
    at: 0.5,
    from: -halfWidth + outer,
    to: -1.75 - inner / 2,
    thickness: inner,
    openings: [],
  },
  {
    id: "living-dining",
    axis: "x",
    at: 1.5,
    from: -1.75 + inner / 2,
    to: halfWidth - outer,
    thickness: inner,
    openings: [{ kind: "gap", from: -1.1, to: 0.5 }],
  },
  {
    id: "bathroom",
    axis: "z",
    at: 2.25,
    from: 1.5 + inner / 2,
    to: sideEnd,
    thickness: inner,
    openings: [{ kind: "door", from: 2.1, to: 3.3 }],
  },
];

export type Room = { id: "living" | "bedroom" | "bathroom" | "kitchen"; floors: Rect[] };

export const rooms: Room[] = [
  { id: "living", floors: [{ x: -1.75, z: -4.25, w: 7, d: 5.75 }] },
  { id: "bedroom", floors: [{ x: -5.25, z: -4.25, w: 3.5, d: 4.75 }] },
  { id: "bathroom", floors: [{ x: 2.25, z: 1.5, w: 3, d: 2.75 }] },
  {
    id: "kitchen",
    floors: [
      { x: -5.25, z: 0.5, w: 3.5, d: 1 },
      { x: -5.25, z: 1.5, w: 7.5, d: 2.75 },
    ],
  },
];

/** The low step outside the front door. */
export const step: Rect = { x: -1.2, z: -4.95, w: 2.4, d: 0.7 };

export type Furniture = Rect & {
  id: string;
  kind:
    | "rug"
    | "bed"
    | "bedside"
    | "wardrobe"
    | "sofa"
    | "armchair"
    | "low-table"
    | "shelf"
    | "plant"
    | "counter"
    | "dining-table"
    | "chair"
    | "toilet"
    | "basin"
    | "shower";
  height: number;
  round?: boolean;
  /** The side its back, or its headboard, is on. */
  back?: "left" | "right" | "top" | "bottom";
};

const table = { x: 0.35, z: 2.85 };
const chair = { size: 0.4, reach: 0.78 };

function chairAt(id: string, dx: number, dz: number, back: Furniture["back"]): Furniture {
  return {
    id,
    kind: "chair",
    x: table.x + dx * chair.reach - chair.size / 2,
    z: table.z + dz * chair.reach - chair.size / 2,
    w: chair.size,
    d: chair.size,
    height: 0.85,
    back,
  };
}

export const furniture: Furniture[] = [
  { id: "rug", kind: "rug", x: 1.2, z: -1.7, w: 2.9, d: 2.4, height: 0.02 },
  { id: "bed", kind: "bed", x: -4.85, z: -3.1, w: 2.05, d: 1.6, height: 0.5, back: "left" },
  { id: "bedside", kind: "bedside", x: -4.85, z: -3.65, w: 0.42, d: 0.42, height: 0.45 },
  { id: "wardrobe", kind: "wardrobe", x: -4.85, z: -0.2, w: 1.5, d: 0.55, height: 1.9 },
  { id: "sofa", kind: "sofa", x: 1.5, z: 0.45, w: 2.3, d: 0.85, height: 0.75, back: "bottom" },
  { id: "armchair", kind: "armchair", x: 0.75, z: -0.95, w: 0.85, d: 0.85, height: 0.75, back: "left" },
  { id: "low-table", kind: "low-table", x: 2.05, z: -0.8, w: 1.2, d: 0.6, height: 0.38 },
  { id: "shelf", kind: "shelf", x: 2.6, z: -3.85, w: 1.8, d: 0.35, height: 1.5 },
  { id: "plant", kind: "plant", x: 4.25, z: 0.7, w: 0.5, d: 0.5, height: 1.1, round: true },
  { id: "counter", kind: "counter", x: -4.85, z: 3.27, w: 3.85, d: 0.6, height: 0.88 },
  {
    id: "dining-table",
    kind: "dining-table",
    x: table.x - 0.55,
    z: table.z - 0.55,
    w: 1.1,
    d: 1.1,
    height: 0.74,
    round: true,
  },
  chairAt("chair-left", -1, 0, "left"),
  chairAt("chair-right", 1, 0, "right"),
  chairAt("chair-top", 0, -1, "top"),
  chairAt("chair-bottom", 0, 1, "bottom"),
  { id: "toilet", kind: "toilet", x: 4.2, z: 1.8, w: 0.62, d: 0.4, height: 0.42, back: "right" },
  { id: "basin", kind: "basin", x: 2.5, z: 3.45, w: 0.55, d: 0.4, height: 0.82 },
  { id: "shower", kind: "shower", x: 4.0, z: 2.95, w: 0.85, d: 0.9, height: 0.08 },
];

/** Turns a stretch of wall into a rectangle on the plan. */
export function wallRect(wall: Wall, from: number, to: number, thickness = wall.thickness): Rect {
  const start = wall.at - thickness / 2;
  return wall.axis === "x"
    ? { x: from, z: start, w: to - from, d: thickness }
    : { x: start, z: from, w: thickness, d: to - from };
}

/** The solid stretches between a wall's openings. */
export function solidRects(wall: Wall): Rect[] {
  const rects: Rect[] = [];
  let from = wall.from;
  for (const opening of [...wall.openings].sort((a, b) => a.from - b.from)) {
    rects.push(wallRect(wall, from, opening.from));
    from = opening.to;
  }
  rects.push(wallRect(wall, from, wall.to));
  return rects;
}
