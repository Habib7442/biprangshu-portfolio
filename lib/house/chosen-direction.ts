import type { Direction } from "./direction";

// Shared by the compass, the Book button and the 3D walk. It lives outside React
// so the walk can follow it without rendering anything again.
let chosen: Direction | null = null;
const listeners = new Set<() => void>();

export function getChosenDirection(): Direction | null {
  return chosen;
}

export function chooseDirection(direction: Direction): void {
  if (direction === chosen) return;
  chosen = direction;
  listeners.forEach((listener) => listener());
}

export function onDirectionChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
