import type { CameraKey } from "./shots";

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** 0 before "from", 1 after "to", soft at both ends. */
export function smooth(value: number, from: number, to: number) {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Starts gently and settles slowly, without passing its end. */
export function settle(t: number) {
  const x = clamp01(t);
  const late = 1 - (1 - x) ** 2.4;
  return mix(x * x * (3 - 2 * x), late, x);
}

type Channel = "height" | "swing" | "frame";

/**
 * A smooth curve through points that never overshoots them (Fritsch-Carlson), so the
 * camera doesn't pause or swing back at a key. "first" and "last" are the slopes at its ends.
 */
export function curve(x: number[], y: number[], first = 0, last = 0) {
  const slope = x.slice(1).map((end, i) => (y[i + 1] - y[i]) / (end - x[i]));
  const tangent = x.map((_, i) => {
    if (i === 0) return first;
    if (i === x.length - 1) return last;
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });

  return (at: number) => {
    if (at <= x[0]) return y[0];
    let i = 0;
    while (i < x.length - 2 && at > x[i + 1]) i++;
    const width = x[i + 1] - x[i];
    const t = clamp01((at - x[i]) / width);
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * y[i] +
      (t3 - 2 * t2 + t) * width * tangent[i] +
      (-2 * t3 + 3 * t2) * y[i + 1] +
      (t3 - t2) * width * tangent[i + 1]
    );
  };
}

/** One number of the camera's key positions as a curve. */
export function cameraCurve(keys: CameraKey[], channel: Channel) {
  return curve(
    keys.map((key) => key.at),
    keys.map((key) => key[channel]),
  );
}

const around = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

/**
 * How far the camera swings round, in degrees, to end beside the front door.
 * 0 looks north. Of the two sides of the door it takes the one where the sun comes
 * in from the side, about 60 degrees off: some walls are lit and the shadows show.
 */
export function cameraSwing(doorAngle: number, besideDoor: number, sunBearing: number) {
  const facing = 180 - doorAngle;
  const [first, second] = [facing - besideDoor, facing + besideDoor].map(around);
  const offSun = (swing: number) => Math.abs(Math.abs(around(180 - swing - sunBearing)) - 60);
  return offSun(first) <= offSun(second) ? first : second;
}
