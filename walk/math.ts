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
 * A smooth curve through the camera's key positions that never overshoots
 * them (Fritsch-Carlson), so the camera doesn't pause or swing back at a key.
 */
export function cameraCurve(keys: CameraKey[], channel: Channel) {
  const x = keys.map((key) => key.at);
  const y = keys.map((key) => key[channel]);
  const slope = x.slice(1).map((end, i) => (y[i + 1] - y[i]) / (end - x[i]));
  const tangent = x.map((_, i) => {
    if (i === 0 || i === x.length - 1) return 0;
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

/**
 * How far the camera swings round, in degrees, to end beside the front door.
 * 0 looks north. It takes the shorter way, so it never turns further than it must.
 */
export function cameraSwing(doorAngle: number, besideDoor: number) {
  const facing = 180 - doorAngle;
  const options = [facing - besideDoor, facing + besideDoor].map(
    (angle) => ((((angle + 180) % 360) + 360) % 360) - 180,
  );
  return Math.abs(options[0]) <= Math.abs(options[1]) + 0.001 ? options[0] : options[1];
}

/** Whether the front door ends up on the left of the picture after that swing. */
export function doorEndsLeft(doorAngle: number, besideDoor: number) {
  return Math.sin(radians(doorAngle - 180 + cameraSwing(doorAngle, besideDoor))) > 0;
}
