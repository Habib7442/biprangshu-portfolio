/** The factory of shot 4: a long shed with a sawtooth roof, four machines and a few crates. */
import type { Rect } from "@/lib/house/plan";
import { builder } from "./build";
import type { Palette } from "./flat";
import { frontLine as front } from "./lane-path";
import { mix } from "./math";
import { bandOut, bandTall, buildShell, shellWalls, type Shell } from "./shell";

const shed: Shell = { half: 5.3, back: 3.2, tall: 3.3, wall: 0.3, beam: 3.02 };
const roof = { teeth: 4, ridge: 1.75, lean: 0.35, edge: 0.13 };
/** How far the front wall slides down. */
export const doorTall = shed.beam;

/** The middle of each machine. They stand well forward, or the beam would hide them from the camera. */
const machines = [-2.75, -0.8, 1.15, 3.1];
const machine = { z: -2.35, half: 0.72, deep: 0.5 };
const crate = 0.84;
/** The low corner of each crate. */
const crates = [
  [-4.9, 0, -3.95], [-4.9, crate, -3.95], [-4, 0, -3.9], [-4.85, 0, -3], [-4.85, crate, -3],
  [4.05, 0, -3.6], [4.05, 0, -2.7], [4.05, crate, -2.7],
] as const;

export const factoryWalls = shellWalls(shed);
/** Keeps the sun off for the stored shadow, except where it reaches in through the open front. */
export const factoryRoof: Rect[] = [{ x: -shed.half, z: front + 2, w: shed.half * 2, d: shed.back - front - 2 }];
export const factoryHeight = shed.tall + roof.ridge / 2;
export const factoryItems: Rect[] = [
  ...machines.map((x) => ({ x: x - machine.half, z: machine.z - machine.deep, w: machine.half * 2, d: machine.deep * 2 })),
  ...crates.filter(([, y]) => y === 0).map(([x, , z]) => ({ x, z, w: crate, d: crate })),
];

export function factory(palette: Palette) {
  const b = builder(palette);
  const { half, back, tall } = shed;
  buildShell(b, shed);
  b.box(-half, half, 0, 0.07, front - 0.4, front - bandOut, "stone");

  // Each tooth climbs towards the side of the camera and ends in its tall window.
  const { teeth, ridge, lean, edge } = roof;
  const wide = (half * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const x0 = -half + i * wide;
    const top = x0 + wide - lean;
    b.slab([[x0, tall], [x0 + wide, tall], [top, tall + ridge]], front, back, "white");

    // Blue along both sloping edges and the ridge.
    const slope = ridge / (top - x0);
    const strip = (from: number, z0: number, z1: number) => {
      const low = tall + (from - x0) * slope;
      b.slab([[from, low], [top, tall + ridge], [top + 0.05, tall + ridge + edge], [from, low + edge]], z0, z1, "neel");
    };
    strip(x0, front - 0.05, front + 0.2);
    strip(x0, back - 0.2, back + 0.05);
    strip(top - 0.2, front + 0.2, back - 0.2);

    // The window: a blue frame, and pale panes just in front of it, so the bars are what is left between.
    const pane = (y0: number, y1: number, z0: number, z1: number, out: number, colour: "neel" | "wall") => {
      const at = (y: number) => mix(x0 + wide, top, y / ridge);
      b.slab([[at(y0), tall + y0], [at(y0) + out, tall + y0], [at(y1) + out, tall + y1], [at(y1), tall + y1]], z0, z1, colour);
    };
    const [low, high, z0, z1, bar] = [0.22, ridge - 0.14, front + 0.5, back - 0.5, 0.1];
    pane(low, high, z0, z1, 0.03, "neel");
    const [across, up] = [5, 2];
    const [w, h] = [(z1 - z0 - bar) / across, (high - low - bar) / up];
    for (let k = 0; k < across * up; k++) {
      const z = z0 + bar + (k % across) * w;
      const y = low + bar + Math.floor(k / across) * h;
      pane(y, y + h - bar, z, z + w - bar, 0.05, "wall");
    }
  }

  for (const x of machines) {
    const { z, half: m, deep: d } = machine;
    b.box(x - m + 0.12, x + m - 0.12, 0, 0.62, z - d + 0.1, z + d - 0.1, "sage");
    b.box(x - m, x + m, 0.62, 0.8, z - d, z + d, "sage");
    b.box(x + 0.08, x + m - 0.08, 0.8, 1.62, z - d + 0.14, z + d - 0.06, "sage");
    b.box(x - 0.42, x + 0.08, 1.16, 1.5, z - 0.2, z + 0.22, "sage");
  }
  for (const [x, y, z] of crates) {
    b.box(x, x + crate, y, y + crate - 0.02, z, z + crate, "wood");
    // One line across.
    const t = 0.012;
    b.box(x - t, x + crate + t, y + 0.35, y + 0.47, z - t, z + crate + t, "straw");
  }
  return b.done();
}

export function factoryDoor(palette: Palette) {
  const b = builder(palette);
  const inner = shed.half - shed.wall;
  b.box(-inner, inner, 0, doorTall, front, front + 0.16, "white");
  b.box(-inner, inner, 0, bandTall, front - bandOut, front, "floor");
  return b.done();
}
