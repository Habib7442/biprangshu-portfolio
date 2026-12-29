/**
 * The walk as numbers. Tune here, not in the code (docs/EXPERIENCE.md section 8).
 * "at" is the scroll position from 0 to 1.
 */

/** How far the visitor scrolls, in screen heights. */
export const walkLength = { desktop: 2.4, phone: 2 };

/** Seconds of easing: the camera has settled about half a second after scrolling stops. */
export const easeRate = 8.5;
export const turnSeconds = 0.7;
/** A long lens, so the house looks like a model and not like a room. */
export const lens = 20;

export type CameraKey = {
  at: number;
  /** Degrees above the ground. 90 looks straight down. */
  height: number;
  /** 0 has north at the top. 1 has swung round to the front door. */
  swing: number;
  /** 0 is the exact size and place of the still drawing. 1 is the size and place below. */
  frame: number;
};

export type CameraPlan = {
  keys: CameraKey[];
  /** Metres that must fit across and down the free part of the screen at the end. */
  fit: { across: number; down: number };
  /** Where the middle of the house ends, as a share of the free part of the screen. */
  place: { x: number; y: number };
  /** How far the last view is turned away from facing the door, in degrees. */
  besideDoor: number;
};

export const cameras: Record<"desktop" | "phone", CameraPlan> = {
  desktop: {
    keys: [
      { at: 0, height: 90, swing: 0, frame: 0 },
      { at: 0.1, height: 90, swing: 0, frame: 0 },
      { at: 0.3, height: 70, swing: 0.16, frame: 0.58 },
      { at: 0.55, height: 54, swing: 0.55, frame: 0.92 },
      { at: 0.8, height: 45, swing: 0.9, frame: 0.98 },
      { at: 1, height: 41, swing: 1, frame: 1 },
    ],
    fit: { across: 19, down: 13 },
    place: { x: 0.53, y: 0.46 },
    besideDoor: 35,
  },
  phone: {
    keys: [
      { at: 0, height: 90, swing: 0, frame: 0 },
      { at: 0.1, height: 90, swing: 0, frame: 0 },
      { at: 0.3, height: 74, swing: 0.14, frame: 0.62 },
      { at: 0.55, height: 57, swing: 0.55, frame: 0.94 },
      { at: 0.8, height: 47, swing: 0.9, frame: 0.96 },
      { at: 1, height: 43, swing: 1, frame: 1 },
    ],
    fit: { across: 13.4, down: 16 },
    place: { x: 0.5, y: 0.36 },
    besideDoor: 35,
  },
};

/** When things happen. "spread" is how long the wave takes to cross the house. */
export const timing = {
  walls: { from: 0.2, spread: 0.24, each: 0.16 },
  tiles: { from: 0.35, spread: 0.22, each: 0.08, lift: 0.16 },
  shutters: { from: 0.42, spread: 0.13, each: 0.1 },
  furniture: { from: 0.55, spread: 0.17, each: 0.08 },
  sun: { from: 0.5, to: 0.82 },
  /** The page's own text and buttons. */
  buttonsFade: { from: 0.07, to: 0.13 },
  titleMove: { desktop: { from: 0.1, to: 0.84 }, phone: { from: 0.28, to: 0.8 } },
  lettersSwap: { from: 0.08, to: 0.12 },
};

/** The sun stays in the east. It only climbs, and drifts a little to the south. */
export const sun = {
  low: { height: 11, bearing: 78 },
  high: { height: 40, bearing: 104 },
};
