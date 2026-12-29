import { describe, expect, it } from "vitest";
import { directionAngle, directions, shortTurn } from "@/lib/house/direction";
import { furniture, house, solidRects, walls, type Rect } from "@/lib/house/plan";

function overlap(a: Rect, b: Rect) {
  const gap = 0.001;
  return (
    a.x + a.w > b.x + gap && b.x + b.w > a.x + gap && a.z + a.d > b.z + gap && b.z + b.d > a.z + gap
  );
}

describe("shortTurn", () => {
  it("always ends on the chosen direction and never turns more than half way", () => {
    for (const from of directions) {
      for (const to of directions) {
        for (const extra of [-720, -360, 0, 360]) {
          const start = directionAngle(from) + extra;
          const end = shortTurn(start, to);
          expect(Math.abs(end - start)).toBeLessThanOrEqual(180);
          expect((((end - directionAngle(to)) % 360) + 360) % 360).toBe(0);
        }
      }
    }
  });

  it("goes from north-west to north by turning 45 degrees on", () => {
    expect(shortTurn(315, "n")).toBe(360);
  });
});

describe("house plan", () => {
  const solids = walls.flatMap(solidRects);

  it("keeps every opening inside its wall", () => {
    for (const wall of walls) {
      for (const { from, to } of wall.openings) {
        expect(from).toBeGreaterThan(wall.from);
        expect(to).toBeLessThan(wall.to);
      }
    }
  });

  it("has no walls on top of each other", () => {
    solids.forEach((a, i) =>
      solids.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)),
    );
  });

  it.each(furniture.map((item) => [item.id, item] as const))(
    "keeps the %s inside the house and out of the walls",
    (_, item) => {
      expect(item.x).toBeGreaterThan(house.x);
      expect(item.z).toBeGreaterThan(house.z);
      expect(item.x + item.w).toBeLessThan(house.x + house.w);
      expect(item.z + item.d).toBeLessThan(house.z + house.d);
      expect(solids.some((wall) => overlap(wall, item))).toBe(false);
    },
  );
});
