"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { useChosenDirection } from "./use-chosen-direction";

/**
 * Takes the chosen direction along to the booking form. It also tells the page when it
 * has scrolled away, so the phone bar only appears then (globals.css).
 */
export function BookButton({ children }: { children: ReactNode }) {
  const direction = useChosenDirection();
  const place = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const page = document.documentElement;
    const watcher = new IntersectionObserver(([entry]) =>
      page.toggleAttribute("data-main-away", !entry.isIntersecting),
    );
    watcher.observe(place.current!);
    return () => {
      watcher.disconnect();
      page.removeAttribute("data-main-away");
    };
  }, []);

  return (
    <span ref={place} data-main-book className="inline-flex">
      <ButtonLink href={direction ? `/book?facing=${direction}` : "/book"} variant="book" size="main">
        {children}
      </ButtonLink>
    </span>
  );
}
