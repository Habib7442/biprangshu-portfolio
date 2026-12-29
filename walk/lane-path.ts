/**
 * Shot 4 as numbers: out through the open top of the house, along the lane and back.
 * Everything belongs to the unturned house, so it is the same for all 8 directions.
 * Seen from the lane, x runs from right to left: the shop stands at minus x, to the right.
 */
import { clamp01, curve, mix, smooth } from "./math";
import { lastDistance } from "./meet-path";
import type { createTimeline } from "./timeline";

type Timeline = ReturnType<typeof createTimeline>;

export const stops = ["home", "shop", "factory", "plot", "online"] as const;
export type Stop = (typeof stops)[number];

/** Where the middle of each plot is. The gaps are wide enough that each stop shows one building only. */
export const places: Record<Stop, number> = { home: 0, shop: -28.5, factory: -55, plot: -81, online: 0 };

/** Every building's front stands on this line, and the lane runs in front of it. */
export const frontLine = -4.25;
export const lane = { from: -9.5, to: -6.5, edge: 0.14, left: 60, right: -145 };

/** At the last stop the phone lies beside the sheet, so the camera stops where both fit on a phone. */
const besidePhone = 0.15;

/** How far the camera still creeps along the lane during a hold, in metres. */
const creep = 0.5;

/** The slowest a move may be shown, in seconds, however quickly the page is scrolled. */
export const moveSeconds: Partial<Record<Parameters<Timeline["span"]>[0], number>> = {
  rise: 1.1,
  "to-shop": 0.8,
  "to-factory": 0.8,
  "to-plot": 0.8,
  "to-online": 1.8,
};
/** Longer trips, after a tap on a mark, take no longer than this. */
const tripSeconds = 1.8;

/** Lets the camera glide where a quick scroll would make it race. */
export function glide(timeline: Timeline, from: number, to: number, end: number, seconds: number) {
  const { name } = timeline.find(from + Math.sign(to - from));
  const slowest = moveSeconds[name];
  if (!slowest) return to;
  const { start, end: last } = timeline.span(name);
  const most = Math.max((last - start) / slowest, Math.abs(end - from) / tripSeconds) * Math.min(seconds, 0.05);
  return from + Math.min(Math.max(to - from, -most), most);
}

export type LanePlan = {
  /** Metres that must fit across and down the free part of the picture. */
  fit: { across: number; down: number };
  /** Where a building's middle stands, as a share of the free part. */
  place: { x: number; y: number };
  /** Degrees above the ground, and beside the front. They never change along the lane. */
  height: number;
  beside: number;
};
export const lanePlans: Record<"desktop" | "phone", LanePlan> = {
  desktop: { fit: { across: 22.5, down: 11.6 }, place: { x: 0.675, y: 0.54 }, height: 28, beside: 22 },
  phone: { fit: { across: 15.2, down: 13.6 }, place: { x: 0.5, y: 0.54 }, height: 30, beside: 22 },
};
/** What the camera looks at: a little above the ground, a little in front of the house. */
const aim = { y: 1, z: -1.2 };

export type LaneState = {
  /** 0 at his window, 1 at the first stop. */
  rise: number;
  /** Metres along the lane. */
  x: number;
  /** The one movement of each stop, 0 to 1. */
  move: Record<Stop, number>;
  /** How far the camera has come back to the house for the last stop. */
  back: number;
  /** The house has its drawn furniture back. It changes while the house is out of sight. */
  asDrawn: boolean;
};

const holdName = (stop: Stop) => `${stop}-hold` as const;

/** Made once for each layout; the result is read on every frame. */
export function laneReader(timeline: Timeline) {
  const holds = stops.map((stop) => timeline.span(holdName(stop)));
  const at: number[] = [];
  const x: number[] = [];
  stops.forEach((stop, i) => {
    const here = places[stop];
    const before = i ? Math.sign(places[stops[i - 1]] - here) : 0;
    const after = i < stops.length - 1 ? Math.sign(places[stops[i + 1]] - here) : 0;
    at.push(holds[i].start, holds[i].end);
    x.push(here + before * creep, here + after * creep);
  });
  x.fill(besidePhone, x.length - 2);
  const along = curve(at, x);
  /** Begins as the camera arrives, and is over well before the middle of the hold. */
  const arriving = (i: number, y: number) => {
    const { start, end } = holds[i];
    const move = i ? start - holds[i - 1].end : 0;
    return smooth(y, start - move * 0.35, start + (end - start) * 0.4);
  };
  return (y: number): LaneState => ({
    rise: timeline.part("rise", y),
    x: along(y),
    move: Object.fromEntries(stops.map((stop, i) => [stop, arriving(i, y)])) as LaneState["move"],
    back: smooth(timeline.part("to-online", y), 0.35, 0.95),
    asDrawn: y > holds[2].start,
  });
}

/** Which text shows: -1 is the heading, on the way to the first stop. */
export function stopAt(timeline: Timeline, y: number) {
  let stop = -1;
  stops.forEach((name, i) => {
    const { start } = timeline.span(holdName(name));
    const before = i ? timeline.span(holdName(stops[i - 1])).end : start;
    if (y >= (before + start) / 2) stop = i;
  });
  return stop;
}

/** A camera that looks at a point from a distance. Yaw 180 looks in at the front door. */
export type Orbit = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  distance: number;
  tan: number;
};

/** From his window to the camera at the end of shot 3, which has crept a little closer by then. */
export const windowDistance = lastDistance;

/** The house in front of the camera at the first stop. "yaw" is on the side with the better light. */
export const laneEnd = (plan: LanePlan, yaw: number, distance: number, tan: number): Orbit => ({
  x: 0,
  y: aim.y,
  z: aim.z,
  yaw,
  pitch: plan.height,
  distance,
  tan,
});

/** One curve from his window up and out through the open top. */
export function riseAt(from: Orbit, to: Orbit, rise: number): Orbit {
  // Up first, then back: the camera must be over the walls before it reaches them.
  const up = smooth(rise, 0, 0.5);
  const back = smooth(rise, 0.06, 1);
  const turn = smooth(rise, 0.12, 1);
  const log = (a: number, b: number, t: number) => Math.exp(mix(Math.log(a), Math.log(b), t));
  return {
    x: mix(from.x, to.x, back),
    y: mix(from.y, to.y, back),
    z: mix(from.z, to.z, back),
    yaw: mix(from.yaw, to.yaw, turn),
    pitch: mix(from.pitch, to.pitch, up),
    distance: log(from.distance, to.distance, back),
    tan: log(from.tan, to.tan, back),
  };
}

/**
 * Laid on the paper the plan is a little smaller and to the left, so the paper has a margin and
 * the phone has room beside it while the camera stays where it is.
 */
export const laidPlan = { x: 0.65, size: 0.8 };

/** How the parts of the house stand while it folds: 1 as in the hero, down to the flat drawing. */
export const foldedTo = (fold: number) => (fold <= 0 ? 1 : mix(0.84, 0.14, clamp01(fold)));
