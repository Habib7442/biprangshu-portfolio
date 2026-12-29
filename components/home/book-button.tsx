"use client";

import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { useChosenDirection } from "./use-chosen-direction";

/** Takes the chosen direction along to the booking form. */
export function BookButton({ children }: { children: ReactNode }) {
  const direction = useChosenDirection();
  return (
    <ButtonLink href={direction ? `/book?facing=${direction}` : "/book"} variant="book" size="main">
      {children}
    </ButtonLink>
  );
}
