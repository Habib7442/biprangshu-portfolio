/** Turns the shot list into places on the page, and says when a text panel shows. */
import { clamp01 } from "./math";
import type { ShotName, ShotPart } from "./shots";

/** Text fades by time and not by scroll, so it is never left half see-through. */
export const fadeSeconds = 0.25;

export type Span = { name: ShotName; start: number; end: number };

/** "before" is what scrolls away before the walk; "screen" is the height of one screen. */
export function createTimeline(list: readonly ShotPart[], device: "desktop" | "phone", screen: number, before: number) {
  let end = before;
  const spans = list.map((part): Span => {
    const start = end;
    end += part[device] * screen;
    return { name: part.name, start, end };
  });
  const span = (name: ShotName) => spans.find((one) => one.name === name)!;
  return {
    end,
    length: end - before,
    span,
    /** How far a part has come at this scroll position, 0 to 1. */
    part(name: ShotName, y: number) {
      const { start, end } = span(name);
      return clamp01((y - start) / (end - start));
    },
    /** Which part this scroll position is in, to find it again after the screen has changed. */
    find(y: number) {
      const { name, start, end } = spans.find((one) => y <= one.end) ?? spans[spans.length - 1];
      return { name, along: clamp01((y - start) / (end - start)) };
    },
  };
}

type Stretch = Pick<Span, "start" | "end">;
const within = ({ start, end }: Stretch, y: number) => y >= start - 1 && y <= end + 1;

/**
 * One frame of a panel's fade. It shows while both the page and the camera, which follows
 * the page a moment later, are inside its hold. A quick swipe past it shows nothing.
 */
export function fadePanel(shown: number, hold: Stretch, scroll: number, camera: number, seconds: number) {
  const towards = within(hold, scroll) && within(hold, camera) ? 1 : -1;
  return clamp01(shown + (towards * seconds) / fadeSeconds);
}

/** The camera waits at the edge of a hold until its panel has gone. */
export function waitForPanel(shown: number, hold: Stretch, camera: number) {
  return shown > 0 ? Math.min(Math.max(camera, hold.start), hold.end) : camera;
}
