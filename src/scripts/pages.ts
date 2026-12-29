import { again } from "./loop";

// One scroll, one page. Touch and keyboard use the browser's own scroll snapping; wheels and
// trackpads get help here, because their momentum would otherwise run through several pages.
const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-panel]:not(.again)"));
const end = document.querySelector<HTMLElement>("[data-end]");

if (end && again && panels.length) {
  // Pinned pages report a moving position, so each page gets a fixed marker to snap to.
  const pages = [...panels, end, again];
  const stops = pages.map(() => {
    const el = document.createElement("div");
    el.className = "stop";
    el.setAttribute("aria-hidden", "true");
    return { el, top: 0, height: 0 };
  });

  const measure = () => {
    let y = 0;
    stops.forEach((stop, i) => {
      const page = pages[i];
      stop.top = panels[i] ? y : page.offsetTop;
      stop.height = page.offsetHeight;
      y += page.offsetHeight + parseFloat(getComputedStyle(page).marginBottom);
      stop.el.style.top = `${stop.top}px`;
      stop.el.style.height = `${stop.height}px`;
    });
  };
  const sizes = new ResizeObserver(measure);
  [...pages, document.documentElement].forEach((el) => sizes.observe(el));
  measure();
  // Added only once they are in place, or the browser would snap to the wrong spot.
  document.body.append(...stops.map((stop) => stop.el));

  const PAUSE = 150; // ms without wheel events that ends a gesture
  const SETTLE = 600; // ms after a turn before a speed-up counts as a new flick
  let last = -Infinity; // time of the previous wheel event
  let turned = -Infinity; // time of the last page turn
  let speed = 0; // recent wheel speed
  let pull = 0; // distance gathered in this gesture
  let spent = false; // this gesture has done its work
  let goal = 0;

  const current = () => {
    const i = stops.findLastIndex((s) => s.top <= scrollY + 2);
    return Math.max(0, i);
  };

  // The stand-in opening has arrived: carry on from the real one.
  let touching = false;
  const restart = () => {
    if (touching || scrollY < stops[stops.length - 1].top - 2) return;
    document.documentElement.classList.add("looped");
    scrollTo({ top: 0, behavior: "instant" });
    goal = 0;
  };
  addEventListener("scroll", restart, { passive: true });
  addEventListener("touchstart", () => { touching = true; }, { passive: true });
  for (const type of ["touchend", "touchcancel"] as const)
    addEventListener(type, (e) => {
      touching = e.touches.length > 0;
      restart();
    }, { passive: true });

  // "Go to the bottom" means the last page, not once around.
  addEventListener("keydown", (e) => {
    if (e.key !== "End" && !(e.key === "ArrowDown" && e.metaKey)) return;
    e.preventDefault();
    if (!document.documentElement.classList.contains("aside"))
      scrollTo({ top: end.offsetTop, behavior: "smooth" });
  });

  addEventListener("wheel", (e) => {
    // Pinch zoom, and sideways swipes to education, stay with the browser.
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const now = performance.now();
    // On education the page is locked, and what is left of this gesture should not count later.
    if (document.documentElement.classList.contains("aside")) {
      spent = true;
      last = now;
      return;
    }
    const size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
    const down = e.deltaY > 0;

    // Momentum only fades, so a pause or a clear speed-up means a new flick.
    if (now - last > PAUSE || (now - turned > SETTLE && size > 20 && size > speed * 2)) {
      spent = false;
      pull = 0;
    }
    last = now;
    speed = speed * 0.7 + size * 0.3;

    const moving = now - turned < SETTLE;
    const at = moving ? goal : current();

    // A page taller than the screen scrolls normally until its edge.
    if (!moving) {
      const { top, height } = stops[at];
      const bottom = top + height - innerHeight;
      if (down ? scrollY < bottom - 2 : scrollY > top + 2 && scrollY <= bottom + 2) {
        spent = true;
        return;
      }
    }

    e.preventDefault();
    pull += size;
    if (spent || pull < 10) return;
    spent = true;
    const next = Math.min(stops.length - 1, Math.max(0, at + (down ? 1 : -1)));
    if (next === at) return;
    goal = next;
    turned = now;
    scrollTo({ top: stops[next].top, behavior: "smooth" });
  }, { passive: false });
}
