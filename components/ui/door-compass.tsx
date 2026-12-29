"use client";

import { useId, useState, type ReactNode } from "react";
import {
  defaultDirection,
  directionAngle,
  directions,
  shortTurn,
  type Direction,
  type DirectionText,
} from "@/lib/house/direction";
import { compass } from "@/lib/house/drawing";

type Props = {
  value: Direction | null;
  onChoose: (direction: Direction) => void;
  question: string;
  text: DirectionText;
  /** The disc and the floor plan, drawn on the server. */
  disc: ReactNode;
  plan: ReactNode;
};

const view = `${-compass.disc} ${-compass.disc} ${compass.disc * 2} ${compass.disc * 2}`;
const lettersAt = (compass.letters / compass.disc) * 50;

/** North stays at the top and the plan turns. Never says a direction is good or bad. */
export function DoorCompass({ value, onChoose, question, text, disc, plan }: Props) {
  const questionId = useId();
  const shown = value ?? defaultDirection;
  const [angle, setAngle] = useState(directionAngle(shown));

  // Turns on from the last angle, so the plan always goes the short way round.
  const target = shortTurn(angle, shown);
  if (target !== angle) setAngle(target);

  return (
    <div className="flex min-w-0 flex-col items-center">
      <p id={questionId} data-walk-fade className="text-body font-semibold leading-label text-center">
        {question}
      </p>

      <div
        role="group"
        aria-labelledby={questionId}
        data-walk-compass
        className="compass relative z-20 mt-2 aspect-square"
      >
        <svg viewBox={view} className="compass-drawing absolute inset-0 size-full" aria-hidden="true">
          {disc}
          <g className="compass-plan" style={{ transform: `rotate(${angle}deg)` }}>
            {plan}
          </g>
        </svg>

        <div data-walk-letters className="absolute inset-0">
          {directions.map((direction) => {
            const radians = (directionAngle(direction) * Math.PI) / 180;
            // Rounded so the server and the browser write the same number.
            const left = (50 + Math.sin(radians) * lettersAt).toFixed(3);
            const top = (50 - Math.cos(radians) * lettersAt).toFixed(3);
            return (
              <button
                key={direction}
                type="button"
                aria-label={text[direction].name}
                aria-pressed={direction === shown}
                onClick={() => onChoose(direction)}
                style={{ left: `${left}%`, top: `${top}%` }}
                className="group absolute flex size-tap -translate-1/2 items-center justify-center rounded-round"
              >
                <span className="compass-letter flex shrink-0 items-center justify-center rounded-round font-semibold transition-colors group-hover:bg-wall-soft group-active:bg-marigold group-aria-pressed:bg-marigold">
                  {text[direction].short}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p aria-live="polite" data-walk-fade className="mt-2 text-balance text-center">
        {text[shown].result}
      </p>
    </div>
  );
}
