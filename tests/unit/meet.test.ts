import { describe, expect, it } from "vitest";
import { frontDoorLeaf } from "@/lib/house/drawing";
import { furniture, solidRects, walls, type Rect } from "@/lib/house/plan";
import { radians } from "@/walk/math";
import { doorTurn, meetPath, meetPlans } from "@/walk/meet-path";
import { pots } from "@/walk/outside";

/** The hero ends on one side of the door or the other; the rest of the way is shared. */
const starts = [
  { name: "desktop, left of the door", yaw: 145, pitch: 36, distance: 54, plan: meetPlans.desktop },
  { name: "desktop, right of the door", yaw: 215, pitch: 36, distance: 54, plan: meetPlans.desktop },
  { name: "phone, left of the door", yaw: 145, pitch: 43, distance: 156, plan: meetPlans.phone },
  { name: "phone, right of the door", yaw: 215, pitch: 43, distance: 156, plan: meetPlans.phone },
];

const away = (r: Rect, x: number, z: number) =>
  Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.z - z, 0, z - r.z - r.d));

/** How far the camera is from the front door as it stands at that moment. */
function fromDoor(m: number, x: number, z: number) {
  const a = radians(doorTurn(m));
  const [dx, dz] = [x - frontDoorLeaf.x, z - frontDoorLeaf.z];
  const local = { x: dx * Math.cos(a) - dz * Math.sin(a), z: dx * Math.sin(a) + dz * Math.cos(a) };
  return away({ x: 0, z: 0, w: frontDoorLeaf.w, d: frontDoorLeaf.d }, local.x, local.z);
}

describe.each(starts)("the way in ($name)", ({ plan, ...hero }) => {
  const path = meetPath({ ...hero, tan: 0.114 }, 0.43, plan.doorTan);

  it("starts exactly where the hero ends", () => {
    const start = path(0);
    expect(start.yaw).toBe(hero.yaw);
    expect(start.pitch).toBe(hero.pitch);
    expect(Math.hypot(start.x, start.y - 1, start.z)).toBeCloseTo(hero.distance);
  });

  it("never touches a wall, the door, a pot or the furniture", () => {
    const solid = walls.flatMap(solidRects);
    for (let m = 0; m <= 1; m += 0.002) {
      const { x, y, z } = path(m);
      if (y < 2.9) {
        for (const wall of solid) expect(away(wall, x, z)).toBeGreaterThan(0.6);
        expect(fromDoor(m, x, z)).toBeGreaterThan(0.6);
      }
      if (y < 1.7) {
        for (const item of furniture) {
          if (item.height > 0.45) expect(away(item, x, z), item.id).toBeGreaterThan(0.3);
        }
        for (const pot of pots) expect(away(pot, x, z)).toBeGreaterThan(0.6);
      }
    }
  });

  it("is one smooth move without jumps or quick turns", () => {
    const step = 0.002;
    let before = path(0);
    let speed = 0;
    for (let m = step; m <= 1; m += step) {
      const now = path(m);
      // Degrees per screen of scroll.
      expect(Math.abs(now.yaw - before.yaw) / step / plan.length).toBeLessThan(260);
      const next = Math.hypot(now.x - before.x, now.z - before.z);
      if (m > 0.2) expect(Math.abs(next - speed)).toBeLessThan(0.012);
      speed = next;
      before = now;
    }
    expect(before.yaw).toBeCloseTo(270, 0);
  });
});
