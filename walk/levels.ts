export type Level = "full" | "light";

/** Starts from what the browser says about itself. The real speed can lower it later. */
export function firstLevel(): Level {
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 8;
  return touch && ((memory !== undefined && memory <= 4) || cores <= 4) ? "light" : "full";
}

/** Watches the time between frames while the walk is moving. */
export function createSpeedCheck(onSlow: (framesPerSecond: number) => void) {
  let frames = 0;
  let time = 0;
  return {
    /** The first frame after a rest has no meaningful time, so it isn't counted. */
    frame(seconds: number) {
      // A long gap is a hidden tab or a page still loading, not slow drawing.
      if (seconds > 0.25) return;
      frames++;
      time += seconds;
      if (time < 2) return;
      const speed = frames / time;
      frames = 0;
      time = 0;
      if (speed < 45) onSlow(speed);
    },
  };
}
