import { describe, expect, it } from "vitest";
import { shotList } from "@/walk/shots";
import { createTimeline, fadePanel, fadeSeconds, waitForPanel } from "@/walk/timeline";

describe.each(["desktop", "phone"] as const)("the shot list on %s", (device) => {
  const timeline = createTimeline(shotList, device, 800, 40);

  it("runs without gaps, and each scene is followed by its hold", () => {
    let end = 40;
    for (const { name } of shotList) {
      expect(timeline.span(name).start).toBe(end);
      end = timeline.span(name).end;
    }
    expect(timeline.end).toBe(end);
    shotList.forEach(({ name }, i) => expect(name.endsWith("-hold")).toBe(i % 2 === 1));
  });

  it("keeps the camera still in a hold, and starts shot 3 only after it", () => {
    const { start, end } = timeline.span("house-hold");
    for (const y of [start, (start + end) / 2, end]) {
      expect(timeline.part("house", y)).toBe(1);
      expect(timeline.part("meet", y)).toBe(0);
    }
  });

  it("finds the same place again on another screen", () => {
    const other = createTimeline(shotList, device, 500, 0);
    const { name, along } = timeline.find(timeline.span("meet").start + 200);
    const { start, end } = other.span(name);
    expect(other.part("meet", start + (end - start) * along)).toBeCloseTo(timeline.part("meet", timeline.span("meet").start + 200));
  });
});

describe("a panel's fade", () => {
  const hold = { name: "house-hold", start: 1000, end: 1800 } as const;
  /** Lets time pass with the page and the camera standing still. */
  const rest = (shown: number, scroll: number, camera = scroll) => {
    for (let time = 0; time < fadeSeconds + 0.02; time += 1 / 60) shown = fadePanel(shown, hold, scroll, camera, 1 / 60);
    return shown;
  };

  it("always ends fully there or fully gone, wherever the scroll stops", () => {
    for (const from of [0, 0.4, 1]) {
      for (let y = 800; y <= 2000; y += 25) expect(rest(from, y)).toBe(y >= 1000 && y <= 1800 ? 1 : 0);
    }
  });

  it("waits for the camera, and shows nothing when the page has already gone past", () => {
    expect(rest(0, 1200, 700)).toBe(0);
    expect(rest(0, 2500, 1400)).toBe(0);
  });

  it("holds the camera until the panel has gone, both ways", () => {
    expect(waitForPanel(0.3, hold, 1900)).toBe(1800);
    expect(waitForPanel(0.3, hold, 900)).toBe(1000);
    expect(waitForPanel(0, hold, 1900)).toBe(1900);
  });
});
