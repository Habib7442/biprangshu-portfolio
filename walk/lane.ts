/**
 * Shot 4: the lane with its shop, factory and plot, and the sheet the house folds onto.
 * Its own file, loaded once the room of shot 3 is ready.
 */
import {
  type Color,
  CylinderGeometry,
  Group,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
  Mesh,
  Plane,
  SphereGeometry,
  Vector3,
} from "three";
import type { Point, Shape } from "@/lib/house/drawing";
import { solidRects, walls } from "@/lib/house/plan";
import { builder } from "./build";
import { flatGeometry, type Palette } from "./flat";
import { frontLine, lane, places, type LaneState } from "./lane-path";
import { mix } from "./math";
import type { Shading } from "./shade";
import { buildTable } from "./table";

type Tools = {
  house: Group;
  palette: Palette;
  shading: Shading;
  /** The colour of shadow on the ground. */
  shade: Color;
  keep: <T extends { dispose(): void }>(thing: T) => T;
  instances: (geometry: BufferGeometry, count: number, material?: Material, parent?: Group) => InstancedMesh;
  place: (mesh: InstancedMesh, i: number, x: number, y: number, z: number, w: number, h: number, d: number) => void;
};

/** Metres from the middle of a plot in which it can be seen. */
const inSight = 34;
const wall = 0.3;
const band = 0.3;

const rect = (id: string, x0: number, x1: number, z0: number, z1: number, fill: Shape["fill"]): Shape => ({
  id,
  lines: [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]],
  closed: true,
  fill,
  layer: "base",
});

function shop(palette: Palette) {
  const b = builder(palette);
  const [half, back, tall] = [3.6, 2.35, 3.3];
  const front = frontLine;
  // Two side walls, the back, and the beam over the open front.
  b.box(-half, -half + wall, 0, tall, front, back, "white");
  b.box(half - wall, half, 0, tall, front, back, "white");
  b.box(-half + wall, half - wall, 0, tall, back - wall, back, "white");
  b.box(-half + wall, half - wall, 2.55, tall, front, front + wall, "white");
  b.box(-half + wall, half - wall, 2.7, 2.85, front + wall, back - wall, "white");
  b.box(-half + wall, half - wall, -0.02, 0.04, front, back - wall, "stone");
  const cap = 0.012;
  b.box(-half - cap, half + cap, tall, tall + 0.03, front - cap, front + wall, "neel");
  b.box(-half - cap, half + cap, tall, tall + 0.03, back - wall, back + cap, "neel");
  b.box(-half - cap, -half + wall, tall, tall + 0.03, front + wall, back - wall, "neel");
  b.box(half - wall, half + cap, tall, tall + 0.03, front + wall, back - wall, "neel");
  // The red band.
  const t = 0.025;
  for (const side of [-1, 1]) {
    const [x0, x1] = side < 0 ? [-half - t, -half] : [half, half + t];
    b.box(x0, x1, 0, band, front - t, back + t, "floor");
    b.box(side < 0 ? -half : half - wall, side < 0 ? -half + wall : half, 0, band, front - t, front, "floor");
  }
  // Counter and shelves.
  b.box(-2.5, 2.5, 0, 0.92, front + 0.7, front + 1.35, "wood");
  b.box(-2.62, 2.62, 0.92, 1, front + 0.6, front + 1.42, "wood");
  const z0 = back - wall - 0.45;
  for (const x of [-2.8, -0.95, 0.9, 2.75]) b.box(x, x + 0.06, 0, 2.3, z0, back - wall, "wood");
  for (const y of [0.55, 1.1, 1.65, 2.24]) b.box(-2.8, 2.8, y, y + 0.06, z0, back - wall, "wood");
  const goods = [
    [-2.55, 1.16, 0.5, 0.34, "neel"], [-1.9, 1.16, 0.6, 0.26, "white"], [-0.7, 1.16, 0.8, 0.36, "floor"],
    [0.35, 1.16, 0.4, 0.28, "neel"], [1.2, 1.16, 0.55, 0.32, "white"], [2, 1.16, 0.55, 0.36, "neel"],
    [-2.45, 1.71, 0.8, 0.36, "white"], [-0.6, 1.71, 0.5, 0.3, "neel"], [0.1, 1.71, 0.5, 0.4, "white"], [1.3, 1.71, 0.9, 0.3, "floor"],
  ] as const;
  for (const [x, y, w, h, colour] of goods) b.box(x, x + w, y, y + h, z0 + 0.06, z0 + 0.4, colour);
  return b.done();
}

/** Lies along its slope from z = 0 towards the lane, so making it shorter rolls it up. */
function awning(palette: Palette) {
  const b = builder(palette);
  const stripes = 13;
  const [half, wide] = [3.45, 6.9 / stripes];
  for (let i = 0; i < stripes; i++) {
    const colour = i % 2 ? "white" : "shutter";
    b.box(-half + i * wide, -half + (i + 1) * wide, 0, 0.05, -1, 0, colour);
  }
  return b.done();
}
function valance(palette: Palette) {
  const b = builder(palette);
  const stripes = 13;
  const [half, wide] = [3.45, 6.9 / stripes];
  for (let i = 0; i < stripes; i++) {
    b.box(-half + i * wide, -half + (i + 1) * wide, -0.34, 0.02, -0.05, 0, i % 2 ? "white" : "shutter");
  }
  return b.done();
}

const shed = { half: 5.7, back: 3.75, tall: 3.3, teeth: 4, ridge: 1.9 };

function factory(palette: Palette) {
  const b = builder(palette);
  const { half, back, tall, teeth, ridge } = shed;
  const front = frontLine;
  b.box(-half, -half + wall, 0, tall, front, back, "white");
  b.box(half - wall, half, 0, tall, front, back, "white");
  b.box(-half + wall, half - wall, 0, tall, back - wall, back, "white");
  b.box(-half + wall, half - wall, tall - 0.3, tall, front, front + wall, "white");
  b.box(-half + wall, half - wall, -0.02, 0.04, front, back - wall, "stone");
  const t = 0.025;
  b.box(-half - t, -half, 0, band, front - t, back + t, "floor");
  b.box(half, half + t, 0, band, front - t, back + t, "floor");
  b.box(-half, -half + wall, 0, band, front - t, front, "floor");
  b.box(half - wall, half, 0, band, front - t, front, "floor");

  // Each tooth climbs towards the side of the camera and ends in its tall window.
  const wide = (half * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x0 = -half + i * wide;
    const top = x0 + wide - 0.35;
    b.slab([[x0, tall], [x0 + wide, tall], [top, tall + ridge]], front, back, "white");
    // Blue along the roof's edges and the ridge.
    const e = 0.13;
    const [dx, dy] = [top - x0, ridge];
    const long = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / long) * e, (dx / long) * e];
    for (const [z0, z1] of [[front - 0.04, front + 0.2], [back - 0.2, back + 0.04]]) {
      b.slab([[x0, tall], [top, tall + ridge], [top + nx, tall + ridge + ny], [x0 + nx, tall + ny]], z0, z1, "neel");
    }
    b.box(top - 0.2, top + 0.05, tall + ridge - 0.05, tall + ridge + e, front - 0.04, back + 0.04, "neel");
    // Glass, with bars later.
    const at = (y: number, out: number) => mix(x0 + wide, top, y / ridge) + out;
    b.slab(
      [[at(0.3, 0.005), tall + 0.3], [at(0.3, 0.05), tall + 0.3], [at(1.65, 0.05), tall + 1.65], [at(1.65, 0.005), tall + 1.65]],
      front + 0.7, back - 0.7, "neel",
    );
  }

  // Four machines and two stacks of crates.
  for (const x of [-3.5, -1.2, 1.1, 3.4]) {
    b.box(x - 0.8, x + 0.8, 0, 0.75, -2.3, -0.9, "sage");
    b.box(x + 0.05, x + 0.75, 0.75, 1.75, -2.1, -1, "sage");
    b.box(x - 0.6, x + 0.05, 1.2, 1.6, -1.9, -1.2, "sage");
  }
  for (const [x, y, z] of [[-4.8, 0, -3.1], [-3.9, 0, -3.1], [-4.8, 0.8, -3.1], [4.8, 0, -3.1], [4.8, 0.8, -3.1], [4.8, 0, -2.2]]) {
    b.box(x - 0.4, x + 0.4, y, y + 0.78, z - 0.4, z + 0.4, "wood");
  }
  return b.done();
}

function factoryDoor(palette: Palette) {
  const b = builder(palette);
  const half = shed.half - wall;
  b.box(-half, half, 0, shed.tall - 0.3, frontLine, frontLine + 0.16, "white");
  b.box(-half, half, 0, band, frontLine - 0.025, frontLine, "floor");
  return b.done();
}

const plot = { x: 5.5, z0: frontLine, z1: 6.05 };

function dashes(): Shape[] {
  const shapes: Shape[] = [];
  const [long, gap] = [0.55, 0.38];
  const { x, z0, z1 } = plot;
  const corners: Point[] = [[-x, z0], [x, z0], [x, z1], [-x, z1]];
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4];
    const whole = Math.hypot(bx - ax, bz - az);
    const count = Math.round((whole + gap) / (long + gap));
    const step = (whole + gap) / count;
    const at = (d: number): Point => [ax + ((bx - ax) * d) / whole, az + ((bz - az) * d) / whole];
    for (let k = 0; k < count; k++) {
      shapes.push({ id: "dash", lines: [[at(k * step), at(k * step + step - gap)]], stroke: "paper", width: 0.13, layer: "base" });
    }
  });
  return shapes;
}

/** Our own house as a drawn plan, in short pieces, so it can be drawn from one end to the other. */
function outline(): Shape[] {
  const scale = 0.76;
  const middle = (plot.z0 + plot.z1) / 2;
  return walls.flatMap((one) =>
    solidRects(one).flatMap(({ x, z, w, d }) => {
      const long = Math.max(w, d);
      const pieces = Math.ceil(long / 0.25);
      return Array.from({ length: pieces }, (_, i) => {
        const [a, b] = [i / pieces, (i + 1) / pieces];
        const [x0, x1] = w > d ? [x + w * a, x + w * b] : [x, x + w];
        const [z0, z1] = w > d ? [z, z + d] : [z + d * a, z + d * b];
        return rect("plan", x0 * scale, x1 * scale, z0 * scale + middle, z1 * scale + middle, "paper");
      });
    }),
  );
}

const trees = [
  { x: places.shop - 6, z: 3.4, size: 1 },
  { x: places.factory - 7.6, z: 1.5, size: 0.95 },
  { x: places.plot + 3.9, z: 4.9, size: 1 },
  { x: places.plot - 4.4, z: 4.7, size: 1.12 },
];

export function buildLane({ house, palette, shading, shade, keep, instances, place }: Tools) {
  const solid = keep(shading.lambert({ vertexColors: true }));
  const flat = () => keep(shading.lambert({ vertexColors: true, depthWrite: false, transparent: true }));
  const drawn = flat();

  const group = (stop: keyof typeof places) => {
    const one = new Group();
    one.position.x = places[stop];
    house.add(one);
    return one;
  };
  const add = (parent: Group, geometry: BufferGeometry, material: Material = solid) => {
    const mesh = new Mesh(keep(geometry), material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const lay = (parent: Group, shapes: Shape[], order: number, material: Material = drawn) => {
    const mesh = add(parent, flatGeometry(shapes, palette, 0), material);
    mesh.castShadow = false;
    mesh.renderOrder = order;
    return mesh;
  };

  const street = group("home");
  const streetMaterial = flat();
  const { from, to, edge, left, right } = lane;
  lay(street, [
    rect("lane", right, left, from, to, "wall"),
    rect("edge", right, left, from, from + edge, "paper"),
    rect("edge", right, left, to - edge, to, "paper"),
  ], -10.9, streetMaterial);

  const shopGroup = group("shop");
  add(shopGroup, shop(palette));
  const cloth = new Group();
  cloth.position.set(0, 2.98, frontLine);
  shopGroup.add(cloth);
  const [roof, hem] = [add(cloth, awning(palette)), add(cloth, valance(palette))];

  const factoryGroup = group("factory");
  add(factoryGroup, factory(palette));
  // The wall goes down into the ground, which draws nothing itself and so can't hide it.
  const above = new Plane(new Vector3(0, 1, 0), 0);
  const sliding = keep(shading.lambert({ vertexColors: true, clippingPlanes: [above], clipShadows: true }));
  const door = add(factoryGroup, factoryDoor(palette), sliding);

  const plotGroup = group("plot");
  lay(plotGroup, dashes(), -10);
  const plan = lay(plotGroup, outline(), -9);
  const points = plan.geometry.getAttribute("position").count;
  const tape = builder(palette);
  tape.box(2.4, 3.2, 0, 0.7, -3.3, -2.6, "marigold");
  tape.box(0.2, 2.4, 0.02, 0.05, -3.1, -2.85, "marigold");
  add(plotGroup, tape.done());

  const table = buildTable({ parent: house, palette, shading, shade, keep });

  const trunks = instances(new CylinderGeometry(0.1, 0.16, 1, 10).translate(0, 0.5, 0), trees.length, undefined, street);
  const crowns = instances(new SphereGeometry(0.5, 16, 12), trees.length, undefined, street);
  trees.forEach(({ x, z, size }, i) => {
    trunks.setColorAt(i, palette.wood);
    crowns.setColorAt(i, palette.leaf);
    place(trunks, i, x, 0, z, size, 1.7 * size, size);
    place(crowns, i, x, 2.6 * size, z, 2.4 * size, 2.2 * size, 2.4 * size);
  });

  const seen = [
    { group: shopGroup, x: places.shop },
    { group: factoryGroup, x: places.factory },
    { group: plotGroup, x: places.plot },
  ];

  return {
    /** "side" is the side of the front the camera stands on: 1 is plus x. */
    draw({ rise, x, move, back }: LaneState, side: number, doorAngle: number) {
      street.visible = rise > 0;
      // The sheet of paper lies on calm, plain ground.
      streetMaterial.opacity = 1 - back;
      for (const one of seen) one.group.visible = rise > 0 && Math.abs(x - one.x) < inSight;
      // The windows in the roof look towards the camera, from either side.
      factoryGroup.scale.x = side;

      const out = mix(0.12, 1.55, move.shop);
      const slope = 0.42;
      roof.rotation.x = -slope;
      roof.scale.z = out;
      hem.position.set(0, -Math.sin(slope) * out, -Math.cos(slope) * out);

      door.position.y = -move.factory * shed.tall;
      door.visible = move.factory < 1;
      plan.geometry.setDrawRange(0, Math.round((points / 6) * move.plot) * 6);

      table.draw(move.online, side, doorAngle);
    },
  };
}

export type Lane = ReturnType<typeof buildLane>;
