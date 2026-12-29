"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A menu that opens under its button. Built on <details>, so it opens
 * without JavaScript; the script only adds the ways to close it.
 */
export function Disclosure({
  summary,
  children,
  className,
  summaryClassName,
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  summaryClassName?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;

    function onPointerDown(event: PointerEvent) {
      if (!details!.contains(event.target as Node)) details!.open = false;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || !details!.open) return;
      details!.open = false;
      details!.querySelector("summary")?.focus();
    }
    function onFocusOut(event: FocusEvent) {
      const next = event.relatedTarget as Node | null;
      if (next && !details!.contains(next)) details!.open = false;
    }
    function onClick(event: MouseEvent) {
      if ((event.target as Element).closest("a")) details!.open = false;
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    details.addEventListener("focusout", onFocusOut);
    details.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      details.removeEventListener("focusout", onFocusOut);
      details.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <details ref={ref} className={`group ${className ?? ""}`}>
      <summary className={`cursor-pointer ${summaryClassName ?? ""}`}>{summary}</summary>
      {children}
    </details>
  );
}
