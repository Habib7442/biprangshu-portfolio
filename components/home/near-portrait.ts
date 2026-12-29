/**
 * Browsers fetch "lazy" pictures long before they are needed. This holds his photo back
 * until its section is about to appear; globals.css keeps its place free until then.
 * In the walk, walk/index.ts asks for it when shot 3 is close.
 */
export function watchPortrait() {
  const section = document.querySelector(".meet");
  if (!section) return;
  const watcher = new IntersectionObserver(
    ([entry]) => {
      // In the walk the section covers the whole way, so being on screen says nothing.
      if (!entry.isIntersecting || document.documentElement.dataset.walk === "on") return;
      document.documentElement.dataset.portraitNear = "";
      watcher.disconnect();
    },
    { rootMargin: "50px" },
  );
  watcher.observe(section);
  return () => watcher.disconnect();
}
