import type { ReactNode } from "react";

// Written out in full so Tailwind can find them. "rows" is the colour of a row under the pointer.
const tones = {
  paper: "bg-paper [--rows:var(--color-wall-soft)]",
  pale: "bg-wall-soft [--rows:var(--color-wall)]",
  wall: "bg-wall",
} as const;

export type Tone = keyof typeof tones;

/** A full-width band of the page with its heading. */
export function Section({ id, tone, title, children }: { id: string; tone: Tone; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`anchor ${tones[tone]}`}>
      <div className="page-width section-space">
        <h2 id={`${id}-title`} className="type-title">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
