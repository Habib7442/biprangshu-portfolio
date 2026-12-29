/**
 * Shot 3 as numbers: from the hero view, through the front door, to the portrait window.
 * The path belongs to the unturned house, so it is the same for all 8 directions.
 * "m" is the place in this shot, 0 to 1.
 */
import { curve, mix, radians, smooth } from "./math";

export const eyeLevel = 1.55;
/** The portrait window is taller than the drawn one. It changes while nobody can see it. */
export const portraitWindow = { from: -2.4, to: -0.4, sill: 0.45, top: 2.35, inside: 4.9, outside: 5.25 };

export type MeetPlan = {
  /** Screens of scroll. */
  length: number;
  /** The most the window may take of the width, and of the free height, in the last view.
   * On phones its height and place follow from the text below it. */
  fit: { across: number; down: number };
  /** Where the middle of the window ends, as a share of the free part of the screen. */
  place: { x: number; y: number };
  /** Half the camera's opening in front of the door, as a tangent. */
  doorTan: number;
};

export const meetPlans: Record<"desktop" | "phone", MeetPlan> = {
  desktop: { length: 1.6, fit: { across: 0.38, down: 0.64 }, place: { x: 0.28, y: 0.43 }, doorTan: 0.4 },
  phone: { length: 1.3, fit: { across: 0.84, down: 1 }, place: { x: 0.5, y: 0.31 }, doorTan: 0.6 },
};

export const meetTiming = {
  doorShuts: { from: 0.01, to: 0.15 },
  doorOpens: { from: 0.2, to: 0.36 },
  /** The window changes size here, behind the shut door and the front wall. */
  windowSwap: 0.19,
  roomLight: { from: 0.12, to: 0.2 },
  leftShutter: { from: 0.58, to: 0.72 },
  rightShutter: { from: 0.67, to: 0.81 },
};

/** The walk from the front step to the window. Yaw 180 looks in at the door, 270 at the window. */
const arrive = 0.25;
const steps = [
  { m: arrive, x: 0, z: -8.6, yaw: 180 },
  { m: 0.36, x: 0, z: -6.5, yaw: 180 },
  { m: 0.46, x: 0, z: -4.75, yaw: 184 },
  { m: 0.55, x: 0.06, z: -3.35, yaw: 199 },
  { m: 0.65, x: 0.25, z: -2.25, yaw: 224 },
  { m: 0.76, x: 0.52, z: -1.65, yaw: 249 },
  { m: 0.88, x: 0.75, z: -1.43, yaw: 265 },
  { m: 1, x: 0.85, z: -1.4, yaw: 270 },
];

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
