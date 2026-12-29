/** The end of shot 4: the sheet of paper the house folds onto, and the phone beside it. */
import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { circle, type Point, type Shape } from "@/lib/house/drawing";
import { builder } from "./build";
import { flatGeometry, type Palette } from "./flat";
import { laidPlan } from "./lane-path";
import { radians, smooth } from "./math";
import { sun } from "./shots";
import type { Shading } from "./shade";

/** The paper, in metres round the middle of the laid plan. The front step keeps clear of its edge. */
const paper = { x: 5.15, z0: -4.95, z1: 4.4, thick: 0.05 };
/** The corners on the side away from the phone lift a little; the nearer one less, or its back would show. */
const lifts = [
  { x: paper.x, z: paper.z0, high: 0.17 },
  { x: paper.x, z: paper.z1, high: 0.34 },
];
const liftReach = 1.6;
const phone = { half: 1.3, long: 5.46, thick: 0.2, corner: 0.42, frame: 0.11, turn: 7 };

function lifted(x: number, z: number) {
  let y = 0;
  for (const corner of lifts) {
    const near = Math.max(0, 1 - (Math.abs(corner.x - x) + Math.abs(corner.z - z)) / liftReach);
    y += corner.high * near * near;
  }
  return y;
}

/** The top of the paper, with soft light over its lifted corners. */
function sheet(palette: Palette) {
  const steps = 30;
  const deep = paper.z1 - paper.z0;
  const geometry = new PlaneGeometry(paper.x * 2, deep, steps, steps).rotateX(-Math.PI / 2);
  geometry.translate(0, 0, (paper.z0 + paper.z1) / 2);
  const place = geometry.getAttribute("position");
  const { r, g, b } = palette.paper;
  const colours = new Float32Array(place.count * 3);
  for (let i = 0; i < place.count; i++) {
    place.setY(i, lifted(place.getX(i), place.getZ(i)));
    colours.set([r, g, b], i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Its cut edge. It lies below the ground, which draws nothing and so can't hide it. */
function sheetEdge(palette: Palette) {
  const b = builder(palette);
  const steps = 26;
  const at = (i: number, j: number, down = 0) => {
    const x = -paper.x + (2 * paper.x * i) / steps;
    const z = paper.z0 + ((paper.z1 - paper.z0) * j) / steps;
    return [x, lifted(x, z) - down, z] as const;
  };
  for (let i = 0; i < steps; i++) {
    for (const j of [0, steps]) b.face([at(i, j), at(i + 1, j), at(i + 1, j, paper.thick), at(i, j, paper.thick)], "line");
    for (const k of [0, steps]) b.face([at(k, i), at(k, i + 1), at(k, i + 1, paper.thick), at(k, i, paper.thick)], "line");
  }
  return b.done();
}

function rounded(half: number, z0: number, z1: number, radius: number): Point[] {
  const points: Point[] = [];
  const corners = [[half - radius, z0 + radius, -90], [half - radius, z1 - radius, 0], [radius - half, z1 - radius, 90], [radius - half, z0 + radius, 180]];
  for (const [x, z, from] of corners) {
    for (let i = 0; i <= 7; i++) {
      const a = radians(from + (i / 7) * 90);
      points.push([x + Math.cos(a) * radius, z + Math.sin(a) * radius]);
    }
  }
  return points;
}

/** A video call with nobody in particular. The far end of the phone is the top of the picture. */
function screen(): Shape[] {
  const { half, long, corner, frame } = phone;
  const [bottom, top, side] = [-long / 2 + frame, long / 2 - frame, half - frame];
  const shape = (id: string, points: Point[], fill: Shape["fill"]): Shape => ({ id, lines: [points], closed: true, fill, layer: "base" });
  const foot = bottom + 1.3;
  const shoulders: Point[] = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI;
    return [Math.cos(a) * 0.86, foot + Math.sin(a) ** 0.8 * 1.18];
  });
  return [
    shape("screen", rounded(side, bottom, top, corner - frame), "wall-soft"),
    shape("picture", [...rounded(side, foot, top, corner - frame).slice(8, 24), [-side, foot], [side, foot]], "wall"),
    shape("shoulders", shoulders, "neel"),
    shape("neck", [[-0.18, foot + 1], [0.18, foot + 1], [0.18, foot + 1.4], [-0.18, foot + 1.4]], "paper"),
    shape("head", circle(0, foot + 1.76, 0.5, 40), "paper"),
    shape("end", circle(0, bottom + 0.64, 0.34, 32), "floor"),
  ];
}

/** A soft shade round something flat that lies on the ground. "reach" is how far it spreads. */
function softShade(half: number, deep: number, reach: number) {
  const size = 128;
  const [w, d] = [half + reach * 3, deep / 2 + reach * 3];
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = Math.abs(((i + 0.5) / size) * 2 - 1) * w - half;
      const z = Math.abs(((j + 0.5) / size) * 2 - 1) * d - deep / 2;
      const away = Math.hypot(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0) * 0.3;
      data.set([255, 255, 255, 255 * Math.min(1, Math.exp(-((Math.max(away, 0) / reach) ** 1.3)))], (j * size + i) * 4);
    }
  }
  const map = new DataTexture(data, size, size);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return { map, geometry: new PlaneGeometry(w * 2, d * 2).rotateX(-Math.PI / 2) };
}

type Tools = {
  parent: Group;
  palette: Palette;
  shading: Shading;
  shade: Color;
  keep: <T extends { dispose(): void }>(thing: T) => T;
};

export function buildTable({ parent, palette, shading, shade, keep }: Tools) {
  const table = new Group();
  table.position.x = laidPlan.x;
  parent.add(table);
  const flat = () => keep(shading.lambert({ vertexColors: true, depthWrite: false, transparent: true, side: DoubleSide }));
  const add = (to: Group, geometry: BufferGeometry, material: Material, order: number) => {
    const mesh = new Mesh(keep(geometry), material);
    mesh.renderOrder = order;
    to.add(mesh);
    return mesh;
  };
  const shadow = (to: Group, half: number, deep: number, reach: number) => {
    const { map, geometry } = softShade(half, deep, reach);
    const material = keep(new MeshBasicMaterial({ color: shade, map: keep(map), transparent: true, depthWrite: false }));
    return add(to, geometry, material, -11) as Mesh<BufferGeometry, MeshBasicMaterial>;
  };

  const paperMaterial = flat();
  add(table, sheetEdge(palette), paperMaterial, -10.6);
  add(table, sheet(palette), paperMaterial, -10.5);
  const under = shadow(table, paper.x, paper.z1 - paper.z0, 0.5);

  const slab = new Group();
  table.add(slab);
  const body = builder(palette);
  body.slab(rounded(phone.half, -phone.long / 2, phone.long / 2, phone.corner), 0, phone.thick, "neel-deep");
  // The outline was drawn standing up; laid down, its thickness points to the sky.
  const bodyMaterial = keep(shading.lambert({ vertexColors: true, transparent: true }));
  add(slab, body.done().rotateX(-Math.PI / 2), bodyMaterial, -4);
  const screenMaterial = flat();
  add(slab, flatGeometry(screen(), palette, phone.thick + 0.004), screenMaterial, -3);
  const phoneUnder = shadow(table, phone.half, phone.long, 0.42);

  return {
    /** "side" is the side the camera stands on, "fold" how flat the house is. */
    draw(fold: number, side: number, doorAngle: number) {
      table.visible = fold > 0;
      if (!table.visible) return;
      const laid = smooth(fold, 0, 0.35);
      const here = smooth(fold, 0.35, 0.7);
      paperMaterial.opacity = laid;
      under.material.opacity = 0.62 * laid;
      bodyMaterial.opacity = screenMaterial.opacity = here;
      phoneUnder.material.opacity = 0.66 * here;
      slab.visible = phoneUnder.visible = here > 0;

      // Towards the back on one side and the front on the other, so both fit the picture.
      const x = -(paper.x + phone.half + (side > 0 ? 0.62 : 0.5));
      const z = side > 0 ? paper.z1 - phone.long / 2 + 0.35 : paper.z0 + phone.long / 2 - 1.4;
      slab.position.set(x, 0, z);
      slab.rotation.y = phoneUnder.rotation.y = radians(phone.turn);

      // The shade leans away from the morning sun, which stays put while the house turns.
      const from = radians(sun.high.bearing - doorAngle);
      const [ax, az] = [-Math.sin(from), Math.cos(from)];
      under.position.set(ax * 0.2, -0.06, (paper.z0 + paper.z1) / 2 + az * 0.2);
      phoneUnder.position.set(x + ax * 0.26, -0.05, z + az * 0.26);
    },
  };
}
