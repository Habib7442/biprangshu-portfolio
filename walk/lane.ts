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
  Vector3,
} from "three";
import type { Shape } from "@/lib/house/drawing";
import { flatGeometry, type Palette } from "./flat";
import { doorTall, factory, factoryDoor, factoryHeight, factoryItems, factoryRoof, factoryWalls } from "./factory";
import { lane, places, type LaneState } from "./lane-path";
import { mix } from "./math";
import type { Shading } from "./shade";
import { groundBuilding } from "./grounded";
import { boundary, outline, plotItems, tape } from "./plot";
import { awning, awningAt, scallops, shop, shopHeight, shopItems, shopWalls } from "./shop";
import { treeCrown } from "./shapes";
import { treeSizes } from "./stored";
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

const rect = (id: string, x0: number, x1: number, z0: number, z1: number, fill: Shape["fill"]): Shape => ({
  id,
  lines: [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]],
  closed: true,
  fill,
  layer: "base",
});

const trees = [
  { stop: "shop", x: -5.4, z: 2.9, size: 1 },
  { stop: "factory", x: -7.6, z: 1.5, size: 0.95 },
  // The smaller one stands further back, so that its shadow leaves most of the plan clear.
  { stop: "plot", x: 4.1, z: 4.9, size: 1.1 },
  { stop: "plot", x: -2.9, z: 6.4, size: 0.8 },
] as const;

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
  const shopGround = groundBuilding({
    group: shopGroup, walls: shopWalls, items: shopItems, height: shopHeight, shading, shade, keep,
  });
  add(shopGroup, shop(palette), shopGround.material);
  const cloth = new Group();
  cloth.position.set(0, awningAt.y, awningAt.z);
  shopGroup.add(cloth);
  const [roof, hem] = [add(cloth, awning(palette)), add(cloth, scallops(palette))];

  const factoryGroup = group("factory");
  const factoryGround = groundBuilding({
    group: factoryGroup, walls: factoryWalls, items: factoryItems, others: factoryRoof, height: factoryHeight, shading, shade, keep,
  });
  add(factoryGroup, factory(palette), factoryGround.material);
  // The wall goes down into the ground, which draws nothing itself and so can't hide it.
  const above = new Plane(new Vector3(0, 1, 0), 0);
  const sliding = keep(shading.lambert({ vertexColors: true, clippingPlanes: [above], clipShadows: true }));
  const door = add(factoryGroup, factoryDoor(palette), sliding);

  const plotGroup = group("plot");
  lay(plotGroup, boundary(), -10);
  const plan = lay(plotGroup, outline(), -9);
  const points = plan.geometry.getAttribute("position").count;
  add(plotGroup, tape(palette));
  const plotGround = groundBuilding({
    group: plotGroup, walls: [], items: plotItems, others: plotItems, height: 0, shading, shade, keep,
  });

  const table = buildTable({ parent: house, palette, shading, shade, keep });

  const trunks = instances(new CylinderGeometry(0.1, 0.16, 1, 10).translate(0, 0.5, 0), trees.length, undefined, street);
  const crowns = instances(treeCrown(), trees.length, undefined, street);
  trees.forEach((_, i) => {
    trunks.setColorAt(i, palette.wood);
    crowns.setColorAt(i, palette.leaf);
  });
  let treesFor = 0;
  /** A tree behind a building stands on the side where the camera can see it. */
  function plant(side: number) {
    if (treesFor === side) return;
    treesFor = side;
    trees.forEach(({ stop, x, z, size }, i) => {
      const at = places[stop] + x * (stop === "plot" ? 1 : side);
      const crown = treeSizes.crown * size;
      place(trunks, i, at, 0, z, size, treeSizes.trunk * size, size);
      place(crowns, i, at, treeSizes.crownFrom * size, z, crown, crown, crown);
    });
    trunks.instanceMatrix.needsUpdate = crowns.instanceMatrix.needsUpdate = true;
  }

  const seen = [
    { stop: "shop", group: shopGroup, ground: shopGround },
    { stop: "factory", group: factoryGroup, ground: factoryGround },
    { stop: "plot", group: plotGroup, ground: plotGround },
  ] as const;

  return {
    /** "side" is the side of the front the camera stands on: 1 is plus x. */
    draw({ rise, x, move, back }: LaneState, side: number, doorAngle: number, ground: { opacity: number; light: boolean }) {
      plant(side);
      street.visible = rise > 0;
      // The sheet of paper lies on calm, plain ground.
      streetMaterial.opacity = 1 - back;
      // The windows in the roof look towards the camera, from either side.
      factoryGroup.scale.x = side;
      for (const { stop, group, ground: own } of seen) {
        group.visible = rise > 0 && Math.abs(x - places[stop]) < inSight;
        if (!group.visible) continue;
        // Only the shop's tree changes sides without its building.
        const near = trees.filter((tree) => tree.stop === stop).map((tree) => ({ ...tree, x: tree.x * (stop === "shop" ? side : 1) }));
        own.update(doorAngle, ground.opacity, ground.light, near);
      }

      const { slope } = awningAt;
      const out = mix(0.1, awningAt.out, move.shop);
      roof.rotation.x = -slope;
      roof.scale.z = out;
      hem.position.set(0, -Math.sin(slope) * out, -Math.cos(slope) * out);

      door.position.y = -move.factory * doorTall;
      door.visible = move.factory < 1;
      plan.geometry.setDrawRange(0, Math.round((points / 6) * move.plot) * 6);

      table.draw(move.online, side, doorAngle);
    },
  };
}

export type Lane = ReturnType<typeof buildLane>;
