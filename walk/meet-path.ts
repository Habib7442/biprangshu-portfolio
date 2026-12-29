/**
 * Shot 3 as numbers: from the hero view, through the front door, to the portrait window.
 * The path belongs to the unturned house, so it is the same for all 8 directions.
 * "m" is the place in this shot, 0 to 1.
 */
import { furniture } from "@/lib/house/plan";
import { curve, mix, radians, smooth } from "./math";

export const eyeLevel = 1.55;
/** The portrait window is taller than the drawn one. It changes while nobody can see it. */
export const portraitWindow = { from: -2.4, to: -0.4, sill: 0.45, top: 2.35, inside: 4.9, outside: 5.25 };

/**
 * Furniture that stands somewhere else in this shot, in metres from its place in the plan.
 * It moves together with the window, unseen. The last view then holds only the window, the
 * wall and the floor, and the hero keeps its room as drawn.
 */
export const moves: Record<string, { x: number; z: number }> = {
  sofa: { x: -1.15, z: 0 },
  armchair: { x: -0.6, z: 0 },
  "low-table": { x: -0.85, z: 0 },
  rug: { x: -1.15, z: 0 },
  plant: { x: -5.63, z: 0.02 },
};
export const meetFurniture = furniture.map((item) => {
  const move = moves[item.id];
  return move ? { ...item, x: item.x + move.x, z: item.z + move.z } : item;
});

/** Each shutter is two leaves that fold together, so an open one is a narrow panel beside him. */
export type Fold = { swing: number; fold: number };
/** The leaf at the hinge swings into the room; the other folds back against it on the way. */
export function shutterFold(open: number, widest: number): Fold {
  const swing = widest * open;
  return { swing, fold: 180 * smooth(swing, 0, 110) };
}

export type MeetPlan = {
  /** Screens of scroll. */
  length: number;
  /** The most the window with its open shutters may take of the width in the last view. */
  across: number;
  /** How wide that is, in metres at the wall. */
  group: number;
  /** How far the shutters open, in degrees. 180 is flat against the wall. */
  shutters: number;
  /** Where the middle of the window ends, as a share of the width. */
  middle: number;
  /** Half the camera's opening in front of the door, as a tangent. */
  doorTan: number;
};

export const meetPlans: Record<"desktop" | "phone", MeetPlan> = {
  desktop: { length: 1.6, across: 0.48, group: 3.1, shutters: 166, middle: 0.27, doorTan: 0.4 },
  phone: { length: 1.3, across: 0.96, group: 2.95, shutters: 115, middle: 0.5, doorTan: 0.6 },
};

export const meetTiming = {
  doorShuts: { from: 0.01, to: 0.15 },
  doorOpens: { from: 0.2, to: 0.36 },
  /** The window changes size here, behind the shut door and the front wall. */
  windowSwap: 0.19,
  roomLight: { from: 0.12, to: 0.2 },
  leftShutter: { from: 0.58, to: 0.72 },
  rightShutter: { from: 0.67, to: 0.81 },
  text: { from: 0.62, to: 0.74 },
};

/** The walk from the front step to the window. Yaw 180 looks in at the door, 270 at the window. */
const arrive = 0.25;
const steps = [
  { m: arrive, x: 0, z: -8.6, yaw: 180 },
  { m: 0.36, x: 0, z: -6.5, yaw: 180 },
  { m: 0.46, x: 0, z: -4.75, yaw: 184 },
  { m: 0.55, x: 0.06, z: -3.35, yaw: 199 },
  { m: 0.65, x: 0.25, z: -2.25, yaw: 224 },
  { m: 0.76, x: 0.68, z: -1.66, yaw: 249 },
  { m: 0.88, x: 1.32, z: -1.43, yaw: 265 },
  { m: 1, x: 1.7, z: -1.4, yaw: 270 },
];
/** From the last camera to the wall with the window. */
export const lastDistance = portraitWindow.inside - 1.7;

/** How far the front door is from standing open, in degrees. 90 is shut. */
export function doorTurn(m: number) {
  const { doorShuts, doorOpens } = meetTiming;
  return 90 * (smooth(m, doorShuts.from, doorShuts.to) - smooth(m, doorOpens.from, doorOpens.to));
}

export type HeroEnd = {
  /** The hero camera as seen from the house, in degrees and metres. */
  yaw: number;
  pitch: number;
  distance: number;
  tan: number;
};

export function meetPath(hero: HeroEnd, endTan: number, doorTan: number) {
  const at = steps.map((step) => step.m);
  const channel = (name: "x" | "z" | "yaw") => {
    const values = steps.map((step) => step[name]);
    const first = name === "z" ? (values[1] - values[0]) / (at[1] - at[0]) : 0;
    return { read: curve(at, values, first), first };
  };
  const [x, z, yaw] = [channel("x"), channel("z"), channel("yaw")];
  const doorZ = -4.25;
  const nearest = doorZ - steps[0].z;
  // In equal steps of closeness, not of metres: the hero camera stands very far away.
  // It arrives at walking pace, so the way in goes on without a stop.
  const closeness = curve([0, arrive], [Math.log(hero.distance), Math.log(nearest)], 0, -z.first / nearest);

  return (m: number) => {
    const down = smooth(m, 0, arrive);
    const opening = mix(Math.log(doorTan), Math.log(endTan), smooth(m, 0.4, 0.95));
    if (m >= arrive) {
      return { x: x.read(m), y: eyeLevel, z: z.read(m), yaw: yaw.read(m), pitch: 0, tan: Math.exp(opening) };
    }
    const distance = Math.exp(closeness(m));
    const pitch = mix(hero.pitch, 0, down);
    const turn = mix(hero.yaw, 180, down);
    const flat = Math.cos(radians(pitch)) * distance;
    return {
      x: Math.sin(radians(turn)) * flat,
      y: mix(1, eyeLevel, down) + Math.sin(radians(pitch)) * distance,
      z: mix(0, doorZ, down) + Math.cos(radians(turn)) * flat,
      yaw: turn,
      pitch,
      tan: Math.exp(mix(Math.log(hero.tan), Math.log(doorTan), down)),
    };
  };
}

export type MeetView = ReturnType<ReturnType<typeof meetPath>>;
