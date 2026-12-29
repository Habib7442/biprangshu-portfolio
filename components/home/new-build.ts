/** Shorter breaks than this can't be worth a question to the server. */
const awayLongEnough = 60_000;

/** Reloads once if the site has been updated since this page was made. */
async function reloadIfOld() {
  try {
    const answer = await fetch(window.location.pathname, { method: "HEAD", cache: "no-store" });
    const build = answer.headers.get("x-build");
    if (!answer.ok || !build || build === process.env.NEXT_PUBLIC_BUILD) return;
    // Only once for each build, so a half-finished update can't make the page reload for ever.
    if (sessionStorage.getItem("reloaded-for") === build) return;
    sessionStorage.setItem("reloaded-for", build);
    window.location.reload();
  } catch {
    // Offline, or storage is blocked. The page they have still works.
  }
}

/**
 * A normal visit always gets the newest page (see the headers in next.config.ts). Phones also
 * bring back tabs and "back" pages without asking the server, so those are checked here.
 */
export function watchForNewBuild() {
  if (process.env.NODE_ENV !== "production") return;
  let left = Date.now();
  const onVisibility = () => {
    if (document.hidden) left = Date.now();
    else if (Date.now() - left > awayLongEnough) reloadIfOld();
  };
  const onShow = (event: PageTransitionEvent) => {
    if (event.persisted) reloadIfOld();
  };
  // Nothing was sent over the network: the page came out of the browser's own store.
  const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (visit?.transferSize === 0) reloadIfOld();

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pageshow", onShow);
  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pageshow", onShow);
  };
}
