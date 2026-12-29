import type { Messages } from "@/messages";

// The same codes as facing_dir in docs/schema.sql, clockwise from north.
export const directions = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;
export type Direction = (typeof directions)[number];

/** Shown until the visitor taps. It is never sent to booking unless they tapped it. */
export const defaultDirection: Direction = "e";

/** Clockwise degrees from north. The unturned plan faces north, so this is also its turn. */
export function directionAngle(direction: Direction): number {
  return directions.indexOf(direction) * 45;
}

/** The angle to turn to from the current one, going the short way round. May pass 360. */
export function shortTurn(current: number, direction: Direction): number {
  const difference = (((directionAngle(direction) - current) % 360) + 540) % 360 - 180;
  return current + difference;
}

export type DirectionText = Messages["directions"];
