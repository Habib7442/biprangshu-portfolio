/** Gives a building on the lane the house's soft shading and stored shadow, each from its own small picture. */
import { type Color, Group, Matrix4, Mesh, PlaneGeometry, Vector2 } from "three";
import type { Rect } from "@/lib/house/plan";
import type { Shading } from "./shade";
import { sun } from "./shots";
import { type Blocker, createStoredSun, softPicture, storedReach, type Tree } from "./stored";

type Options = {
  group: Group;
  /** Its walls. Each set that belongs together is one entry, so that corners get darker. */
  walls: Rect[][];
  /** What stands on the floor. */
  items: Rect[];
  /** What else keeps the sun off the ground: a roof, or something small. */
  others?: Blocker[];
  height: number;
  shading: Shading;
  shade: Color;
  keep: <T extends { dispose(): void }>(thing: T) => T;
};

export function groundBuilding({ group, walls, items, others = [], height, shading, shade, keep }: Options) {
  const stored = createStoredSun([...walls.flat(), ...others], height);
  const toHouse = new Matrix4();
  const own = {
    toHouse: { value: toHouse },
    softShade: { value: keep(softPicture(walls, items)) },
    softAmount: { value: new Vector2(1, 1) },
    storedSun: { value: keep(stored.texture) },
  };
  // Draws only what the ground under the whole scene doesn't know: this building's own shading.
  const patchMaterial = keep(shading.ground(shade, { ...own, bands: { value: 0 } }));
  const patch = new Mesh(keep(new PlaneGeometry(storedReach * 2 - 1, storedReach * 2 - 1).rotateX(-Math.PI / 2)), patchMaterial);
  patch.receiveShadow = false;
  // After the lane and the lines on the plot, or the stored shadow would stop at them.
  patch.renderOrder = -8.5;
  group.add(patch);

  let storedFor = NaN;
  return {
    material: keep(shading.lambert({ vertexColors: true }, undefined, own)),
    /** "light" is the level without a shadow map. The trees stand where the building sees them. */
    update(doorAngle: number, opacity: number, light: boolean, trees: Tree[]) {
      group.updateWorldMatrix(true, false);
      toHouse.copy(group.matrixWorld).invert();
      patchMaterial.opacity = opacity;
      if (!light || storedFor === doorAngle) return;
      storedFor = doorAngle;
      // The factory is mirrored for a camera on the other side, and the sun is seen from inside it.
      stored.update((sun.high.bearing - doorAngle) * group.scale.x, sun.high.height, trees);
    },
  };
}
