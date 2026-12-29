"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { showsPhoneBar } from "@/lib/phone-bar";

const noSubscription = () => () => {};

/** Book and WhatsApp, fixed to the bottom of phones. Hidden on /book and /admin. */
export function PhoneBar({ label, children }: { label: string; children: ReactNode }) {
  // "Page not found" is built once for every address, so its HTML always has the
  // bar. The first render must match that HTML; the real address is used after it.
  const shown = useSyncExternalStore(
    noSubscription,
    () => showsPhoneBar(window.location.pathname),
    () => true,
  );
  if (!shown) return null;

  // The outer box keeps space in the page, so the bar never covers the footer.
  return (
    <div className="phone-bar-space md:hidden">
      <nav
        aria-label={label}
        className="phone-bar phone-bar-space page-width fixed inset-x-0 bottom-0 z-10 grid auto-cols-fr grid-flow-col gap-3 border-t border-line bg-paper pt-2"
      >
        {children}
      </nav>
    </div>
  );
}
