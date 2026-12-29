import type { WalkView } from "./index";

/** Development only, at /?tune=1. Its plain text is for us, so it isn't in messages/. */
export function showTuning({ scene, level, position, goTo, onDraw }: WalkView) {
  const panel = document.createElement("div");
  panel.dataset.tune = "";
  panel.className =
    "fixed left-2 top-24 z-40 border-divider border-neel bg-paper p-2 type-small whitespace-pre";
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "7";
  slider.step = "0.001";
  slider.ariaLabel = "Scroll position";
  const numbers = document.createElement("div");
  panel.append(slider, numbers);
  document.body.append(panel);
  slider.addEventListener("input", () => goTo(Number(slider.value)));

  let average = 1 / 60;
  const show = (seconds: number) => {
    average += (seconds - average) * 0.1;
    const at = position();
    const { height, swing, distance, scale } = scene.report;
    const { calls, triangles } = scene.renderer.info.render;
    if (document.activeElement !== slider) slider.value = String(at);
    numbers.textContent = [
      `scroll ${(at * 100).toFixed(1)}%   shot ${at < 0.1 ? 1 : at <= 1 ? 2 : at <= 2 ? 3 : 4}   ${level()}`,
      `camera height ${height.toFixed(1)}°  swing ${swing.toFixed(1)}°`,
      `distance ${distance.toFixed(1)} m  scale ${scale.toFixed(1)} px/m`,
      `${(1 / average).toFixed(0)} frames/s  ${calls} calls  ${triangles} triangles`,
    ].join("\n");
  };
  onDraw(show);
  show(1 / 60);
  return () => panel.remove();
}
