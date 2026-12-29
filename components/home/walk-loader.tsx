"use client";

import { useEffect } from "react";
import { onDirectionChange } from "@/lib/house/chosen-direction";
import { watchPortrait } from "./near-portrait";
import { watchForNewBuild } from "./new-build";

/** The still page is kept when the visitor or the device asks for less. */
function wantsStillPage() {
  const { connection, deviceMemory } = navigator as {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    connection?.saveData === true ||
    (deviceMemory !== undefined && deviceMemory < 2)
  );
}

/** Fetches the 3D walk once the page is loaded and quiet, or at the first scroll or tap. */
export function WalkLoader({ walk: wanted }: { walk: boolean }) {
  useEffect(watchForNewBuild, []);
  useEffect(watchPortrait, []);
  useEffect(() => {
    const section = document.querySelector<HTMLElement>("[data-walk-section]");
    if (!wanted || !section || wantsStillPage()) return;

    let gone = false;
    let started = false;
    let walk: Awaited<ReturnType<typeof import("@/walk").startWalk>> = null;
    let removeTuning = () => {};
    const tuning =
      process.env.NODE_ENV === "development" &&
      new URLSearchParams(window.location.search).has("tune");

    async function load() {
      if (started) return;
      started = true;
      stopWaiting();
      try {
        const { startWalk } = await import("@/walk");
        if (gone) return;
        walk = await startWalk({
          section: section!,
          watchSpeed: !tuning,
          onReady: async (view) => {
            if (process.env.NODE_ENV !== "development" || !tuning) return;
            const { showTuning } = await import("@/walk/tune");
            if (!gone) removeTuning = showTuning(view);
          },
        });
        if (gone) walk?.remove();
      } catch (error) {
        // No 3D file or no WebGL. The still page is already complete.
        if (process.env.NODE_ENV === "development") console.warn("Walk not started:", error);
      }
    }

    // Safari has no requestIdleCallback yet.
    const whenIdle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 300));
    const onLoad = () => whenIdle(() => load(), { timeout: 3000 });
    const stopChoosing = onDirectionChange(load);
    function stopWaiting() {
      window.removeEventListener("load", onLoad);
      window.removeEventListener("scroll", load);
      stopChoosing();
    }
    window.addEventListener("scroll", load, { passive: true });
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => motion.matches && walk?.rest();
    motion.addEventListener("change", onMotion);

    return () => {
      gone = true;
      stopWaiting();
      motion.removeEventListener("change", onMotion);
      removeTuning();
      walk?.remove();
    };
  }, [wanted]);

  return null;
}
