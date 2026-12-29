/**
 * Soft shading worked out once, seen from above: how dark each spot is because walls
 * or furniture stand close to it. Small pictures, so reading them costs almost nothing.
 */
import { DataTexture, LinearFilter, RGBAFormat } from "three";
import { furniture, heights, step, wallRect, walls, type Rect } from "@/lib/house/plan";
import { radians } from "./math";
import { outside } from "./outside";

/** Metres from the middle of the house to the edge of the pictures. */
export const storedReach = 13;
const softSize = 384;
const sunSize = 192;

type Darkness = { strength: number; reach: number };

/** The stretches of a wall between its doors. Windows count as wall. */
function stretches() {
  return walls.map((wall) => {
    const rects: Rect[] = [];
    let from = wall.from;
    for (const { kind, from: a, to: b } of [...wall.openings].sort((p, q) => p.from - q.from)) {
      if (kind === "window") continue;
      rects.push(wallRect(wall, from, a));
      from = b;
    }
    rects.push(wallRect(wall, from, wall.to));
    return rects;
  });
}

function picture(size: number) {
  const data = new Uint8Array(size * size * 4).fill(255);
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.magFilter = texture.minFilter = LinearFilter;
  return { data, texture };
}

/** Darkens a channel around a group of rectangles. Separate groups add up in corners. */
function darken(data: Uint8Array, channel: number, rects: Rect[], { strength, reach }: Darkness) {
  const cell = (storedReach * 2) / softSize;
  const far = reach * 4;
  const index = (at: number) => Math.max(0, Math.min(softSize - 1, Math.floor((at + storedReach) / cell)));
  const x0 = index(Math.min(...rects.map((r) => r.x)) - far);
  const x1 = index(Math.max(...rects.map((r) => r.x + r.w)) + far);
  const z0 = index(Math.min(...rects.map((r) => r.z)) - far);
  const z1 = index(Math.max(...rects.map((r) => r.z + r.d)) + far);
  for (let j = z0; j <= z1; j++) {
    const z = (j + 0.5) * cell - storedReach;
    for (let i = x0; i <= x1; i++) {
      const x = (i + 0.5) * cell - storedReach;
      let near = far;
      for (const r of rects) {
        const dx = Math.max(r.x - x, 0, x - r.x - r.w);
        const dz = Math.max(r.z - z, 0, z - r.z - r.d);
        near = Math.min(near, Math.hypot(dx, dz));
      }
      if (near >= far) continue;
      const o = (j * softSize + i) * 4 + channel;
      data[o] *= 1 - strength * Math.exp(-near / reach);
    }
  }
}

/** The same for any building: its walls, and what stands on the ground. */
export function softPicture(groups: Rect[][], items: Rect[]) {
  const { data, texture } = picture(softSize);
  for (const rects of groups) darken(data, 0, rects, { strength: 0.58, reach: 0.4 });
  for (const item of items) darken(data, 1, [item], { strength: 0.52, reach: 0.17 });
  texture.needsUpdate = true;
  return texture;
}

export function softShading(items = furniture) {
  const { data, texture } = picture(softSize);
  for (const rects of stretches()) darken(data, 0, rects, { strength: 0.58, reach: 0.4 });
  for (const item of items) {
    if (item.kind === "rug") continue;
    darken(data, 1, [item], { strength: item.height > 0.6 ? 0.6 : 0.52, reach: 0.17 });
  }
  for (const item of [step, ...outside]) darken(data, 1, [item], { strength: 0.5, reach: 0.17 });
  texture.needsUpdate = true;
  return texture;
}

/** Where the walls keep the sun off the ground, for phones without a shadow map. */
export function createStoredSun(rects = stretches().flat(), tall = heights.wall) {
  const { data, texture } = picture(sunSize);
  const cell = (storedReach * 2) / sunSize;
  const raw = new Float32Array(sunSize * sunSize);
  const swap = new Float32Array(sunSize * sunSize);

  /** "bearing" is the sun's direction as seen from the unturned house, in degrees. */
  function update(bearing: number, height: number) {
    const toSun = { x: Math.sin(radians(bearing)), z: -Math.cos(radians(bearing)) };
    const long = tall / Math.tan(radians(height));
    raw.fill(0);
    for (let j = 0; j < sunSize; j++) {
      const z = (j + 0.5) * cell - storedReach;
      for (let i = 0; i < sunSize; i++) {
        const x = (i + 0.5) * cell - storedReach;
        for (const r of rects) {
          // Does the line from here towards the sun pass this wall below its top?
          const ax = (r.x - x) / toSun.x;
          const bx = (r.x + r.w - x) / toSun.x;
          const az = (r.z - z) / toSun.z;
          const bz = (r.z + r.d - z) / toSun.z;
          const enter = Math.max(Math.min(ax, bx), Math.min(az, bz), 0);
          const leave = Math.min(Math.max(ax, bx), Math.max(az, bz), long);
          if (enter < leave) {
            raw[j * sunSize + i] = 1;
            break;
          }
        }
      }
    }
    // Two passes of a small blur in each direction make the edge soft.
    for (let pass = 0; pass < 2; pass++) {
      for (const [from, to, next] of [[raw, swap, 1], [swap, raw, sunSize]] as const) {
        for (let k = next; k < to.length - next; k++) {
          to[k] = (from[k - next] + from[k] * 2 + from[k + next]) / 4;
        }
      }
    }
    for (let k = 0; k < raw.length; k++) data[k * 4] = raw[k] * 255;
    texture.needsUpdate = true;
  }

  data.fill(0);
  texture.needsUpdate = true;
  return { texture, update };
}
