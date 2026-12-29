import {
  compassShapes,
  houseShapes,
  type Shape,
  type Token,
} from "@/lib/house/drawing";

// Written out in full so Tailwind can find them.
const fills: Record<Token, string> = {
  neel: "fill-neel",
  "neel-deep": "fill-neel-deep",
  wall: "fill-wall",
  "wall-soft": "fill-wall-soft",
  paper: "fill-paper",
  floor: "fill-floor",
  "floor-deep": "fill-floor-deep",
  shutter: "fill-shutter",
  "shutter-deep": "fill-shutter-deep",
  marigold: "fill-marigold",
};
const strokes: Record<Token, string> = {
  neel: "stroke-neel",
  "neel-deep": "stroke-neel-deep",
  wall: "stroke-wall",
  "wall-soft": "stroke-wall-soft",
  paper: "stroke-paper",
  floor: "stroke-floor",
  "floor-deep": "stroke-floor-deep",
  shutter: "stroke-shutter",
  "shutter-deep": "stroke-shutter-deep",
  marigold: "stroke-marigold",
};

const round = (value: number) => Math.round(value * 1000) / 1000;

function pathData({ lines, closed }: Shape) {
  return lines
    .map((line) => `M${line.map(([x, z]) => `${round(x)} ${round(z)}`).join("L")}${closed ? "z" : ""}`)
    .join("");
}

function shapePath(shape: Shape, animated: boolean) {
  const { id, fill, stroke, width, late } = shape;
  const motion = animated
    ? [stroke && "plan-line", stroke && late && "plan-late", fill && (stroke ? "plan-solid" : "plan-fill")]
    : [];
  return (
    <path
      key={id}
      d={pathData(shape)}
      pathLength={stroke && animated ? 1 : undefined}
      strokeWidth={stroke ? width : undefined}
      className={[fill ? fills[fill] : "fill-none", stroke && strokes[stroke], ...motion]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

/** The floor plan from above, in metres. Its lines draw themselves once (globals.css). */
export function FloorPlan() {
  return <g>{houseShapes.map((shape) => shapePath(shape, true))}</g>;
}

/** The disc under the plan. */
export function CompassDisc() {
  return <g>{compassShapes.map((shape) => shapePath(shape, false))}</g>;
}
