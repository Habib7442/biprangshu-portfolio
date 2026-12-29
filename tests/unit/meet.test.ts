import { describe, expect, it } from "vitest";
import { frontDoorLeaf } from "@/lib/house/drawing";
import { furniture, solidRects, walls, type Rect } from "@/lib/house/plan";
import { radians } from "@/walk/math";
import {
  doorTurn,
  meetFurniture,
  meetPath,
  meetPlans,
  meetTiming,
  portraitWindow,
  shutterFold,
} from "@/walk/meet-path";
import { pots } from "@/walk/outside";
import { shotList } from "@/walk/shots";

/** The hero ends on one side of the door or the other; the rest of the way is shared. */
const starts = [
  { name: "desktop, left of the door", yaw: 145, pitch: 36, distance: 54, device: "desktop" },
  { name: "desktop, right of the door", yaw: 215, pitch: 36, distance: 54, device: "desktop" },
  { name: "phone, left of the door", yaw: 145, pitch: 43, distance: 156, device: "phone" },
  { name: "phone, right of the door", yaw: 215, pitch: 43, distance: 156, device: "phone" },
] as const;

const away = (r: Rect, x: number, z: number) =>
  Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.z - z, 0, z - r.z - r.d));

/** How far the camera is from the front door as it stands at that moment. */
function fromDoor(m: number, x: number, z: number) {
  const a = radians(doorTurn(m));
  const [dx, dz] = [x - frontDoorLeaf.x, z - frontDoorLeaf.z];
  const local = { x: dx * Math.cos(a) - dz * Math.sin(a), z: dx * Math.sin(a) + dz * Math.cos(a) };
  return away({ x: 0, z: 0, w: frontDoorLeaf.w, d: frontDoorLeaf.d }, local.x, local.z);
}

describe.each(starts)("the way in ($name)", ({ device, ...hero }) => {
  const plan = meetPlans[device];
  const screens = shotList.find((shot) => shot.name === "meet")![device];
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
        for (const item of m < meetTiming.windowSwap ? furniture : meetFurniture) {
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
      expect(Math.abs(now.yaw - before.yaw) / step / screens).toBeLessThan(260);
      const next = Math.hypot(now.x - before.x, now.z - before.z);
      if (m > 0.2) expect(Math.abs(next - speed)).toBeLessThan(0.012);
      speed = next;
      before = now;
    }
    expect(before.yaw).toBeCloseTo(270, 0);
  });
});

describe.each([meetPlans.desktop, meetPlans.phone])("the folding shutters", ({ shutters: widest }) => {
  const leaf = (portraitWindow.to - portraitWindow.from) / 4;
  /** The fold and the free edge: how far into the room, and how far from the hinge along the wall. */
  const edges = (open: number) => {
    const { swing, fold } = shutterFold(open, widest);
    const [a, b] = [radians(swing), radians(swing - fold)];
    const joint = { room: Math.sin(a) * leaf, along: Math.cos(a) * leaf };
    return [joint, { room: joint.room + Math.sin(b) * leaf, along: joint.along + Math.cos(b) * leaf }];
  };

  it("close the window exactly and end beside it, never in front of him", () => {
    expect(edges(0)[1].along).toBeCloseTo(leaf * 2);
    for (const { along } of edges(1)) expect(along).toBeLessThan(0.01);
  });

  it("pass through nothing while they open", () => {
    const camera = meetPath({ yaw: 145, pitch: 36, distance: 54, tan: 0.114 }, 0.43, 0.4);
    for (let m = meetTiming.leftShutter.from; m <= 1; m += 0.005) {
      const { x, z } = camera(m);
      for (const open of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
        for (const { room, along } of edges(open)) {
          // Never back through the wall or the glass line, and never over to the other shutter.
          expect(room).toBeGreaterThan(-0.001);
          expect(along).toBeLessThan(leaf * 2 + 0.001);
          for (const at of [portraitWindow.from + along, portraitWindow.to - along]) {
            const front = portraitWindow.inside - 0.1 - room;
            expect(Math.hypot(front - x, at - z)).toBeGreaterThan(1);
            for (const item of meetFurniture) {
              if (item.height > portraitWindow.sill) expect(away(item, front, at), item.id).toBeGreaterThan(0.1);
            }
          }
        }
      }
    }
  });
});
