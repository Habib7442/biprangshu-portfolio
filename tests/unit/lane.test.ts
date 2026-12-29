import { describe, expect, it } from "vitest";
import { solidRects, walls, type Rect } from "@/lib/house/plan";
import { glide, laneEnd, lanePlans, laneReader, places, riseAt, stopAt, stops, windowDistance } from "@/walk/lane-path";
import { radians } from "@/walk/math";
import { portraitWindow } from "@/walk/meet-path";
import { shotList } from "@/walk/shots";
import { createTimeline } from "@/walk/timeline";

const away = (r: Rect, x: number, z: number) =>
  Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.z - z, 0, z - r.z - r.d));

describe.each(["desktop", "phone"] as const)("the lane on %s", (device) => {
  const timeline = createTimeline(shotList, device, 800, 0);
  const read = laneReader(timeline);
  const hold = (stop: (typeof stops)[number]) => timeline.span(`${stop}-hold`);

  it("is no longer than agreed", () => {
    const screens = (timeline.end - timeline.span("rise").start) / 800;
    expect(screens).toBeLessThanOrEqual((device === "phone" ? 5 : 4) + 1e-9);
  });

  it("almost stops in each hold, in front of the right building", () => {
    for (const stop of stops) {
      const { start, end } = hold(stop);
      for (const y of [start, (start + end) / 2, end]) expect(Math.abs(read(y).x - places[stop])).toBeLessThan(0.6);
      expect(read((start + end) / 2).move[stop]).toBe(1);
    }
  });

  it("changes the furniture back only while the house is far away", () => {
    for (let y = timeline.span("rise").start, before = false; y < timeline.end; y += 2) {
      const { asDrawn, x } = read(y);
      if (asDrawn !== before) expect(Math.abs(x)).toBeGreaterThan(40);
      before = asDrawn;
    }
  });

  it("shows the text of each stop, and the heading before the first", () => {
    expect(stopAt(timeline, hold("home").start - 5)).toBe(-1);
    stops.forEach((stop, i) => expect(stopAt(timeline, hold(stop).start)).toBe(i));
  });

  it("glides back to the house however fast the page is scrolled", () => {
    const { start, end } = timeline.span("to-online");
    let [y, seconds] = [start, 0];
    while (y < end && seconds < 5) [y, seconds] = [glide(timeline, y, end, end, 1 / 60), seconds + 1 / 60];
    expect(seconds).toBeGreaterThan(1.2);
    expect(seconds).toBeLessThan(2.5);
  });

  it.each([158, 202])("rises out of the room without touching a wall (ending at %i degrees)", (yaw) => {
    const start = { x: portraitWindow.inside, y: 1.55, z: -1.4, yaw: 270, pitch: 0, distance: windowDistance, tan: 0.4 };
    const end = laneEnd(lanePlans[device], yaw, device === "phone" ? 150 : 58, 0.114);
    const solid = walls.flatMap(solidRects);
    for (let rise = 0; rise <= 1; rise += 0.002) {
      const { x, y, z, yaw: turn, pitch, distance } = riseAt(start, end, rise);
      const flat = Math.cos(radians(pitch)) * distance;
      const eye = { x: x + Math.sin(radians(turn)) * flat, y: y + Math.sin(radians(pitch)) * distance, z: z + Math.cos(radians(turn)) * flat };
      if (eye.y > 2.95) continue;
      for (const wall of solid) expect(away(wall, eye.x, eye.z), `at ${rise.toFixed(3)}`).toBeGreaterThan(0.3);
    }
  });
});
