/** What stands outside the front door. Only the 3D house has it; the drawing stays simple. */
import type { Rect } from "@/lib/house/plan";

/** Two wide steps, the lower one first. */
export const frontSteps: (Rect & { height: number })[] = [
  { x: -1.5, z: -5.45, w: 3, d: 1.2, height: 0.15 },
  { x: -1.5, z: -4.9, w: 3, d: 0.65, height: 0.3 },
];
export const pots: (Rect & { height: number })[] = [
  { x: -2.4, z: -5.0, w: 0.56, d: 0.56, height: 0.5 },
  { x: 1.85, z: -4.95, w: 0.42, d: 0.42, height: 0.38 },
];
export const planter: Rect = { x: -4.75, z: -4.85, w: 2.0, d: 0.45 };

export const outside: Rect[] = [frontSteps[0], ...pots, planter];
