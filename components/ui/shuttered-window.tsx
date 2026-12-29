import type { CSSProperties } from "react";
import { settings } from "@/lib/settings";

/** Green shutters framing his portrait. Shows nothing until there is a real photo. */
export function ShutteredWindow({ alt }: { alt: string }) {
  const { portrait } = settings;
  if (!portrait) return null;
  const { path, widths, width, height } = portrait;
  return (
    <div className="shuttered-window">
      <span className="window-shutter" />
      <div className="window-opening" style={{ "--portrait-shape": width / height } as CSSProperties}>
        {/* Made in the right sizes by "npm run portrait", and shared with the 3D walk. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          data-portrait
          src={`${path}-${widths.at(-1)}.webp`}
          srcSet={widths.map((size) => `${path}-${size}.webp ${size}w`).join(", ")}
          sizes="(width < 64rem) 80vw, 36rem"
          width={width}
          height={height}
          alt={alt}
          loading="lazy"
          decoding="async"
        />
      </div>
      <span className="window-shutter" />
    </div>
  );
}
