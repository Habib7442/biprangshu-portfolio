/**
 * Makes the web versions of his portrait. Run it after replacing the original:
 *   npm run portrait
 * The original is assets/portrait/biprangshu-portrait.webp or .png, with the background
 * already removed. It is only cropped and made smaller: never flipped, stretched or recoloured.
 * The half see-through pixels of the cut-out edge are the one exception (see cleanEdge).
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const original = ["png", "webp"]
  .map((type) => `assets/portrait/biprangshu-portrait.${type}`)
  .find((file) => existsSync(file));
if (!original) throw new Error("No original in assets/portrait");

/** From just above his hair to the middle of his chest, as shares of the original. */
const crop = { left: 0.08, top: 0, width: 0.84, height: 0.56 };
const widths = [480, 900, 1400];
const mostBytes = 120 * 1024;

const { width, height } = await sharp(original).metadata();
const area = {
  left: Math.round(crop.left * width),
  top: Math.round(crop.top * height),
  width: Math.round(crop.width * width),
  height: Math.round(crop.height * height),
};
// Never larger than the real photo.
const largest = Math.min(widths.at(-1), area.width);
const sizes = [...widths.filter((wanted) => wanted < largest * 0.85), largest];

/**
 * Cutting out the background leaves dark, half see-through pixels round him. They take the
 * colour of the nearest solid pixel. Everything inside the outline stays as it is.
 */
function cleanEdge(data, wide, high) {
  const solid = 240;
  const before = Buffer.from(data);
  for (let y = 0; y < high; y++) {
    for (let x = 0; x < wide; x++) {
      const o = (y * wide + x) * 4;
      const alpha = before[o + 3];
      if (alpha >= solid) {
        data[o + 3] = 255;
        continue;
      }
      if (alpha < 16) {
        data[o + 3] = 0;
        continue;
      }
      let nearest = Infinity;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= wide || ny >= high) continue;
          const n = (ny * wide + nx) * 4;
          const away = dx * dx + dy * dy;
          if (before[n + 3] < solid || away >= nearest) continue;
          nearest = away;
          before.copy(data, o, n, n + 3);
        }
      }
    }
  }
}

const { data, info } = await sharp(original)
  .extract(area)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
cleanEdge(data, info.width, info.height);
const raw = { width: info.width, height: info.height, channels: 4 };

await mkdir("public/images", { recursive: true });
for (const wanted of sizes) {
  let quality = 88;
  let file;
  do {
    file = await sharp(data, { raw })
      .resize({ width: wanted })
      .webp({ quality, alphaQuality: 95, effort: 6 })
      .toBuffer();
    quality -= 4;
  } while (file.length > mostBytes && quality > 40);
  if (file.length > mostBytes) throw new Error(`${wanted}px is still over 120 KB`);
  await writeFile(`public/images/biprangshu-portrait-${wanted}.webp`, file);
  console.log(`${wanted}px wide: ${Math.round(file.length / 1024)} KB, quality ${quality + 4}`);
}
await writeFile(
  "lib/portrait.json",
  `${JSON.stringify({ path: "/images/biprangshu-portrait", widths: sizes, width: area.width, height: area.height }, null, 2)}\n`,
);
