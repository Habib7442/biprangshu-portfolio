/** Gives a building on the lane the house's soft shading and stored shadow, each from its own small picture. */
import { type Color, Group, Matrix4, Mesh, PlaneGeometry, Vector2 } from "three";
import type { Rect } from "@/lib/house/plan";
import type { Shading } from "./shade";
import { sun } from "./shots";
import { createStoredSun, softPicture, storedReach } from "./stored";

type Options = {
  group: Group;
  /** Its walls. Each set that belongs together is one entry, so that corners get darker. */
  walls: Rect[][];
  /** What stands on the floor. */
  items: Rect[];
  height: number;
  shading: Shading;
  shade: Color;
  keep: <T extends { dispose(): void }>(thing: T) => T;
};

export function groundBuilding({ group, walls, items, height, shading, shade, keep }: Options) {
  const stored = createStoredSun(walls.flat(), height);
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
  patch.renderOrder = -11.5;
  group.add(patch);

  let storedFor = NaN;
  return {
    material: keep(shading.lambert({ vertexColors: true }, undefined, own)),
    /** "light" is the level without a shadow map. */
    update(doorAngle: number, opacity: number, light: boolean) {
      group.updateWorldMatrix(true, false);
      toHouse.copy(group.matrixWorld).invert();
      patchMaterial.opacity = opacity;
      if (!light || storedFor === doorAngle) return;
      storedFor = doorAngle;
      stored.update(sun.high.bearing - doorAngle, sun.high.height);
    },
  };
}
