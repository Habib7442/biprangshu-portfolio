import { describe, expect, it } from "vitest";
import { directionAngle, directions } from "@/lib/house/direction";
import { cameraCurve, cameraSwing, doorEndsLeft, settle } from "@/walk/math";
import { cameras } from "@/walk/shots";

const plans = Object.entries(cameras);

describe("camera", () => {
  it.each(plans)("ends beside the front door for every direction (%s)", (_, plan) => {
    for (const direction of directions) {
      const door = directionAngle(direction);
      const swing = cameraSwing(door, plan.besideDoor);
      // 0 means the door points straight at the camera.
      const fromCamera = ((((door - 180 + swing) % 360) + 540) % 360) - 180;
      expect(Math.abs(fromCamera)).toBeCloseTo(plan.besideDoor);
      expect(doorEndsLeft(door, plan.besideDoor)).toBe(fromCamera > 0);
      expect(Math.abs(swing)).toBeLessThanOrEqual(180 - plan.besideDoor);
    }
  });

  it.each(plans)("starts flat above the drawing and never swings back (%s)", (_, plan) => {
    for (const channel of ["height", "swing", "frame"] as const) {
      const curve = cameraCurve(plan.keys, channel);
      expect(curve(0)).toBe(plan.keys[0][channel]);
      expect(curve(0.1)).toBeCloseTo(curve(0));
      expect(curve(1)).toBeCloseTo(plan.keys.at(-1)![channel]);
      const down = curve(1) < curve(0);
      for (let at = 0; at < 1; at += 0.01) {
        const step = curve(at + 0.01) - curve(at);
        expect(down ? -step : step).toBeGreaterThanOrEqual(-1e-9);
      }
    }
  });
});

it("parts settle without going past their end", () => {
  expect(settle(0)).toBe(0);
  expect(settle(1)).toBe(1);
  for (let t = 0; t < 1; t += 0.01) expect(settle(t + 0.01)).toBeGreaterThanOrEqual(settle(t));
});
