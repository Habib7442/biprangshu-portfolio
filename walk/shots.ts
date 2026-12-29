/**
 * The walk as numbers. Tune here, not in the code (docs/EXPERIENCE.md section 8).
 * "at" is the scroll position from 0 to 1.
 */

/**
 * The shot list, in order. The numbers are how far the visitor scrolls, in screen heights.
 * In a "hold" the camera has arrived and almost rests, and the text of that scene stands still
 * to be read. A panel with a button holds longer than one without.
 * On phones a normal swipe travels about 1.1 screens. A shorter hold could be swiped past.
 */
export const shotList = [
  { name: "house", desktop: 2.4, phone: 2 },
  { name: "house-hold", desktop: 0.7, phone: 1.15 },
  { name: "meet", desktop: 1.6, phone: 1.3 },
  { name: "meet-hold", desktop: 0.85, phone: 1.2 },
  // Shot 4 keeps one panel on the screen, so its holds may be shorter than a swipe.
  { name: "rise", desktop: 0.5, phone: 0.6 },
  { name: "home-hold", desktop: 0.5, phone: 0.6 },
  { name: "to-shop", desktop: 0.24, phone: 0.28 },
  { name: "shop-hold", desktop: 0.5, phone: 0.6 },
  { name: "to-factory", desktop: 0.23, phone: 0.28 },
  { name: "factory-hold", desktop: 0.5, phone: 0.6 },
  { name: "to-plot", desktop: 0.23, phone: 0.28 },
  { name: "plot-hold", desktop: 0.5, phone: 0.6 },
  { name: "to-online", desktop: 0.3, phone: 0.56 },
  { name: "online-hold", desktop: 0.5, phone: 0.6 },
] as const;
export type ShotPart = (typeof shotList)[number];
export type ShotName = ShotPart["name"];

/** How little the camera drifts during a hold: degrees round the house, share closer, metres. */
export const drift = { swing: 1.5, closer: 0.012, forward: 0.05 };

/** Seconds of easing: the camera has settled about half a second after scrolling stops. */
export const easeRate = 8.5;
export const turnSeconds = 0.7;
/** A long lens, so the house looks like a model and not like a room. */
export const lens = 13;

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
      { at: 0.8, height: 41, swing: 0.9, frame: 0.98 },
      { at: 1, height: 36, swing: 1, frame: 1 },
    ],
    fit: { across: 21.6, down: 11.6 },
    place: { x: 0.655, y: 0.5 },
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
    fit: { across: 15.2, down: 21 },
    place: { x: 0.5, y: 0.34 },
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
  /** The stored soft shading, and the drawing's lines giving way to the real thing. */
  softWalls: { from: 0.24, to: 0.55 },
  softFurniture: { from: 0.6, to: 0.82 },
  linesFade: { from: 0.58, to: 0.76 },
  floors: { from: 0.36, to: 0.6 },
  /** The page's own text and buttons. */
  buttonsFade: { from: 0.07, to: 0.13 },
  titleMove: { desktop: { from: 0.1, to: 0.84 }, phone: { from: 0.28, to: 0.8 } },
  lettersSwap: { from: 0.08, to: 0.12 },
  /** The compass gives way to plain ground, which turns a little deeper than the page. */
  discFade: { from: 0.14, to: 0.38 },
  ringShow: { from: 0.24, to: 0.44 },
  ground: { from: 0.1, to: 0.45 },
};

/** Morning sun, low in the east-north-east. It only climbs a little. */
export const sun = {
  low: { height: 15, bearing: 74 },
  high: { height: 27, bearing: 66 },
};
