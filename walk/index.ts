import { getChosenDirection, onDirectionChange } from "@/lib/house/chosen-direction";
import { defaultDirection, directionAngle, shortTurn } from "@/lib/house/direction";
import { compass } from "@/lib/house/drawing";
import { createSpeedCheck, firstLevel, type Level } from "./levels";
import { clamp01, smooth } from "./math";
import { createScene, pause, type Layout, type WalkScene } from "./scene";
import { cameras, easeRate, shotList, timing, turnSeconds, type ShotName } from "./shots";
import { createTimeline, fadePanel, waitForPanel } from "./timeline";

export type WalkView = {
  scene: WalkScene;
  level: () => Level;
  position: () => number;
  /** Scrolls the page to a place in the walk: 0 to 1 is shots 1 and 2, 1 to 2 is shot 3. */
  goTo: (at: number) => void;
  onDraw: (listener: (seconds: number) => void) => void;
};

type Options = { section: HTMLElement; watchSpeed: boolean; onReady?: (view: WalkView) => void };

const find = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[${name}]`)!;

/** The height of the screen with the phone's address bar away, or with it showing. */
function screenHeight(unit: "lvh" | "svh") {
  const probe = document.createElement("div");
  probe.style.cssText = `position:fixed;visibility:hidden;height:100${unit}`;
  document.body.append(probe);
  const { height } = probe.getBoundingClientRect();
  probe.remove();
  return height;
}

/**
 * Builds the 3D house out of sight and swaps it in for the drawing. Returns a
 * function that puts the still page back, or null if the still page should stay.
 */
export async function startWalk({ section, watchSpeed, onReady }: Options) {
  const stage = find(section, "data-walk-stage");
  const content = find(section, "data-walk-content");
  const drawing = find(section, "data-walk-compass");
  const title = find(section, "data-walk-title");
  const canvas = find(section, "data-walk-canvas") as HTMLCanvasElement;
  const panel = section.querySelector<HTMLElement>(".walk-panel")!;
  const letterButtons = find(section, "data-walk-letters");
  const meetText = find(section, "data-meet-text");
  const portrait = section.querySelector<HTMLImageElement>("[data-portrait]");
  const texts = [...section.querySelectorAll<HTMLElement>("[data-walk-fade]")];
  const question = texts.find((element) => element.dataset.walkFade !== "early")!;
  const header = document.querySelector<HTMLElement>(".site-header")!;
  const phoneBar = document.querySelector<HTMLElement>("nav.phone-bar");
  const page = document.documentElement;

  const letters = [...letterButtons.querySelectorAll("button")].map((b) => b.textContent!.trim());
  let level = firstLevel();
  // A file of its own, so neither is large. If either can't load, the still page stays.
  const meetModule = await import("./meet");
  await pause();
  const scene = await createScene(canvas, level, letters, getComputedStyle(document.body).fontFamily, meetModule);

  // Let the line drawing finish, and any turn the visitor has just started.
  await Promise.allSettled(drawing.getAnimations({ subtree: true }).map((a) => a.finished));

  /** The blue hero must still fill the screen, or making the page longer would show. */
  const unmoved = section.getBoundingClientRect().bottom >= window.innerHeight - 1;
  if (!unmoved || !document.contains(section)) {
    scene.dispose();
    return null;
  }

  let timeline = createTimeline(shotList, "desktop", 1, 0);
  /** How far a small phone scrolls to see the whole compass, before the walk begins. */
  let lead = 0;
  let sharpness: "first" | "best" | "low" = "first";
  let titleTravel = 0;
  let phone = false;
  /** The scroll position the picture shows, in pixels. It eases after the real one. */
  let y = 0;
  /** The same as a place in the walk, 0 to 1. */
  let at = 0;
  /** The place in shot 3, 0 to 1. */
  let m = 0;
  let angle = directionAngle(getChosenDirection() ?? defaultDirection);
  let turn: { from: number; to: number; began: number } | null = null;
  let frame = 0;
  let last = 0;
  let stopped = false;
  let running = false;
  const listeners: ((seconds: number) => void)[] = [];

  const target = () => Math.min(Math.max(window.scrollY, 0), timeline.end);
  function moveTo(next: number) {
    y = next;
    at = timeline.part("house", y);
    m = timeline.part("meet", y);
  }

  function measure() {
    phone = window.innerWidth < 1024;
    const tall = screenHeight("lvh");
    // The panels are measured where they lie at the end of the section, not where they hold still.
    delete page.dataset.walkPanel;
    // The text of shot 3 stands on the phone bar, however tall that is.
    page.style.setProperty("--walk-bar", `${phoneBar?.offsetHeight ?? 0}px`);

    const headerHeight = header.offsetHeight;
    const { offsetWidth: width, offsetHeight: height } = stage;
    // What a small screen can't fit scrolls until its end shows, and then holds.
    // Otherwise the lowest directions would be gone before anyone could tap them.
    const clear = screenHeight("svh") - (phoneBar?.offsetHeight ?? 0);
    const holdAt = Math.min(headerHeight, clear - (phone ? content.offsetHeight : height));
    lead = headerHeight - holdAt;
    timeline = createTimeline(shotList, phone ? "phone" : "desktop", tall, lead);
    page.style.setProperty("--walk-after", `${timeline.end - timeline.span("house-hold").start}px`);
    // Held higher up, the stage can end above the foot of the screen. The house may not.
    const below = Math.max(0, tall - holdAt - height);
    section.style.height = `${timeline.length + height + below}px`;
    stage.style.top = `${holdAt}px`;
    canvas.style.height = `${height + below}px`;

    const stageBox = stage.getBoundingClientRect();
    // On phones the title waits under the header, but never on top of the question.
    const questionAt = question.getBoundingClientRect().top - stageBox.top + holdAt;
    const titleTop = Math.min(headerHeight + 12, questionAt - title.offsetHeight - 8);
    page.style.setProperty("--walk-title-top", `${titleTop}px`);
    const box = drawing.getBoundingClientRect();
    const layout: Layout = {
      width,
      height: height + below,
      flat: {
        x: box.left - stageBox.left + box.width / 2,
        y: box.top - stageBox.top + box.height / 2,
        scale: box.width / (compass.disc * 2),
      },
      free: {
        x: 0,
        y: lead,
        width,
        height: clear - headerHeight,
      },
      camera: cameras[phone ? "phone" : "desktop"],
      // Counted on the smallest screen, with the browser's own bars showing.
      above:
        screenHeight("svh") -
        headerHeight -
        meetText.offsetHeight -
        parseFloat(getComputedStyle(meetText.closest(".meet")!).paddingBottom),
    };
    scene.resize(layout);
    // On desktop the closing text stands in the open ground beside the house, never on it.
    page.style.setProperty("--walk-panel-room", `${Math.round(scene.houseLeft())}px`);
    // The text stands on the bare ground there, so shadows keep clear of it. This is its place at
    // the end of the walk, when the foot of the section meets the foot of the picture.
    const text = panel.firstElementChild!.getBoundingClientRect();
    const up = section.getBoundingClientRect().bottom - layout.height;
    scene.keepClear(phone ? null : new DOMRect(text.x, text.y - up, text.width, text.height));
    // Its place without our own shift, which would otherwise be measured too.
    title.style.transform = "";
    titleTravel = title.getBoundingClientRect().bottom - header.getBoundingClientRect().bottom + 24;
  }

  const fades = new Map<HTMLElement, number>();
  function fade(element: HTMLElement, amount: number) {
    if (fades.get(element) === amount) return;
    fades.set(element, amount);
    element.style.opacity = String(amount);
    // Hidden buttons must not be pressed or reached with the keyboard.
    element.style.visibility = amount === 0 ? "hidden" : "";
  }

  /** The text of each scene, and the hold in which it shows. Later scenes add a line here. */
  const panels: { element: HTMLElement; hold: ShotName; shown: number }[] = [
    { element: panel, hold: "house-hold", shown: 0 },
    { element: meetText, hold: "meet-hold", shown: 0 },
  ];
  /** Hidden, a panel can still be read out and reached with the keyboard, but not tapped. */
  function showPanel({ element, shown }: (typeof panels)[number]) {
    element.style.opacity = String(shown);
    element.style.pointerEvents = shown === 1 ? "auto" : "none";
  }
  /** One frame of every fade. Returns true while one is still on its way. */
  function movePanels(seconds: number) {
    let moving = false;
    for (const one of panels) {
      const before = one.shown;
      one.shown = fadePanel(before, timeline.span(one.hold), target(), y, seconds);
      if (one.shown !== before) showPanel(one);
      if (one.shown !== before && one.shown % 1 !== 0) moving = true;
    }
    return moving;
  }
  const onMeetFocus = () => panels[1].shown < 1 && goTo(2);
  meetText.addEventListener("focusin", onMeetFocus);

  let groundSet = -1;
  /** The page's own blue is the ground, so the header and the edges never show a seam. */
  function setGround() {
    const amount = Math.round(smooth(at, timing.ground.from, timing.ground.to) * 100);
    if (amount === groundSet) return;
    groundSet = amount;
    page.style.setProperty("--walk-ground", `${amount}%`);
  }

  function movePage() {
    setGround();
    // Only the panel that is due holds still over the picture; an unseen one costs time to draw.
    const due = m > 0 ? "meet" : at > 0.5 ? "house" : "";
    if (due) page.dataset.walkPanel = due;
    else delete page.dataset.walkPanel;
    // The phone bar takes over once the main button has faded.
    page.toggleAttribute("data-main-faded", phone && y > 60);
    const { buttonsFade, lettersSwap } = timing;
    const titleMove = timing.titleMove[phone ? "phone" : "desktop"];
    title.style.transform = `translateY(${-titleTravel * smooth(at, titleMove.from, titleMove.to)}px)`;
    for (const element of texts) {
      // On phones the title holds still while these scroll up to it, so they go sooner.
      const early = phone && element.dataset.walkFade === "early";
      fade(element, 1 - (early ? smooth(y, 6, 60) : smooth(at, buttonsFade.from, buttonsFade.to)));
    }
    fade(letterButtons, 1 - smooth(at, lettersSwap.from, lettersSwap.to));
  }

  let meetAsked = false;
  let meetReady = false;
  async function buildMeet() {
    if (meetAsked || y === 0) return;
    meetAsked = true;
    await scene.buildMeet();
    meetReady = true;
    if (!stopped) draw();
  }

  let portraitAsked = false;
  /** His photo loads once the visitor is close to it, and only once for the page and the 3D. */
  async function loadPortrait() {
    if (portraitAsked || !meetReady || !portrait || at < 0.9) return;
    portraitAsked = true;
    page.dataset.portraitNear = "";
    portrait.loading = "eager";
    await portrait.decode().catch(() => {});
    if (stopped || !portrait.naturalWidth) return;
    scene.showPortrait(portrait);
    draw();
  }

  function draw() {
    movePage();
    buildMeet();
    loadPortrait();
    scene.draw(at, m, [timeline.part("house-hold", y), timeline.part("meet-hold", y)], angle, getChosenDirection() ?? defaultDirection);
  }

  const speed = createSpeedCheck((framesPerSecond) => {
    if (!watchSpeed) return;
    // Sharpness goes first: it is hard to see, while losing the shadows changes the picture.
    const struggling = framesPerSecond < 25;
    if (sharpness !== "low") {
      sharpness = "low";
      scene.setSharpness(sharpness);
      if (!struggling) return;
    } else if (level === "light" && framesPerSecond < 30) {
      return rest();
    }
    if (level === "full") {
      level = "light";
      scene.setLevel(level);
    }
  });

  function tick(now: number) {
    frame = 0;
    if (stopped) return;
    const seconds = running ? (now - last) / 1000 : 1 / 60;
    last = now;
    if (running) speed.frame(seconds);
    running = true;

    const end = target();
    const eased = y + (end - y) * (1 - Math.exp(-Math.min(seconds, 0.05) * easeRate));
    let next = Math.abs(end - eased) < 0.4 ? end : eased;
    for (const { shown, hold } of panels) next = waitForPanel(shown, timeline.span(hold), next);
    moveTo(next);
    const fading = movePanels(seconds);
    if (turn) {
      const t = clamp01((now - turn.began) / (turnSeconds * 1000));
      angle = turn.from + (turn.to - turn.from) * smooth(t, 0, 1);
      if (t === 1) turn = null;
    }

    if (y > 0 && sharpness === "first") {
      sharpness = "best";
      scene.setSharpness(sharpness);
    }
    draw();
    listeners.forEach((listener) => listener(seconds));
    if (y !== end || turn || fading) wake();
    else running = false;
  }

  function wake() {
    if (!frame && !stopped) frame = requestAnimationFrame(tick);
  }

  function onScroll() {
    // The stage has left the screen and the walk has finished: nothing to draw.
    if (y === target() && !turn) return;
    wake();
  }

  const stopListening = onDirectionChange(() => {
    turn = { from: angle, to: shortTurn(angle, getChosenDirection()!), began: performance.now() };
    wake();
  });

  let width = window.innerWidth;
  let tall = window.innerHeight;
  /** 1 and 2 are the middle of the holds that end shots 2 and 3. */
  function placeOf(to: number) {
    if (to <= 0) return 0;
    const middle = Number.isInteger(to);
    const name = to < 1 ? "house" : to === 1 ? "house-hold" : to < 2 ? "meet" : "meet-hold";
    const { start, end } = timeline.span(name);
    return start + (end - start) * (middle ? 0.5 : to % 1);
  }
  function goTo(to: number) {
    window.scrollTo({ top: placeOf(to), behavior: "instant" });
  }

  function onResize() {
    // A phone's address bar changes only the height, and only a little.
    if (window.innerWidth === width && Math.abs(window.innerHeight - tall) < 120) return;
    width = window.innerWidth;
    tall = window.innerHeight;
    const beyond = window.scrollY - timeline.end;
    const { name, along } = timeline.find(y);
    const started = y > lead;
    measure();
    const { start, end } = timeline.span(name);
    if (beyond > 0) window.scrollTo({ top: timeline.end + beyond, behavior: "instant" });
    else if (started) window.scrollTo({ top: start + (end - start) * along, behavior: "instant" });
    moveTo(target());
    draw();
    wake();
  }

  function clearStyles() {
    title.style.transform = "";
    for (const { element } of panels) element.style.opacity = element.style.pointerEvents = "";
    for (const element of [...texts, letterButtons]) {
      element.style.opacity = "";
      element.style.visibility = "";
    }
  }

  function removeStage() {
    page.style.removeProperty("--walk-ground");
    page.removeAttribute("data-main-faded");
    delete page.dataset.walkPanel;
    window.removeEventListener("scroll", backToTop);
    delete page.dataset.walk;
    section.style.height = "";
    stage.style.top = "";
  }

  function backToTop() {
    if (window.scrollY <= 1) removeStage();
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    stopListening();
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    meetText.removeEventListener("focusin", onMeetFocus);
    canvas.removeEventListener("webglcontextlost", rest);
    canvas.style.height = "";
    clearStyles();
    scene.dispose();
  }

  /** Shows the still drawing again, without moving the page under the visitor. */
  function rest() {
    if (stopped) return;
    stop();
    page.dataset.walk = "still";
    // The flat window may be in view at once, where near-portrait.ts would not notice it.
    if (meetText.getBoundingClientRect().top < window.innerHeight) page.dataset.portraitNear = "";
    window.addEventListener("scroll", backToTop, { passive: true });
    backToTop();
  }

  // The stage takes its new layout first, so it can be measured in place.
  page.dataset.walk = "on";
  panels.forEach(showPanel);
  measure();
  moveTo(target());
  draw();
  canvas.addEventListener("webglcontextlost", rest);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  wake();

  onReady?.({
    scene,
    level: () => level,
    position: () => at + m,
    goTo,
    onDraw: (listener) => listeners.push(listener),
  });

  return {
    rest,
    remove() {
      stop();
      removeStage();
    },
  };
}
