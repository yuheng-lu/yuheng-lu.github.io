import { isVertical, touching, zoomed } from "./input";

// The opening is two pages side by side: the name, and education to its right.
// Swiping and trackpads work natively; this adds the labels, arrow keys and smooth movement.
const opening = document.querySelector<HTMLElement>("[data-opening]");
const track = opening?.querySelector<HTMLElement>("[data-track]");
const education = track?.querySelector<HTMLElement>("#education");

/** Education is a side room: the way down is only open from the name. */
export const onEducation = () =>
  !!track && track.scrollLeft > track.clientWidth / 2 && scrollY < innerHeight / 2;

/** Puts the name back, unseen, while the opening is off screen. */
export const showName = () => track?.scrollTo({ left: 0, behavior: "instant" });

if (opening && track && education) {
  const behavior = (): ScrollBehavior =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const go = {
    home: () => track.scrollTo({ left: 0, behavior: behavior() }),
    education: () => track.scrollTo({ left: track.clientWidth, behavior: behavior() }),
    experience: () => scrollTo({ top: opening.offsetHeight, behavior: behavior() }),
  };

  opening.querySelectorAll<HTMLAnchorElement>("[data-go]").forEach((a) =>
    a.addEventListener("click", (e) => {
      // Leave "open in a new tab" and similar clicks to the browser.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go[a.dataset.go as keyof typeof go]();
    }));

  // The lock works by cancelling input, never by changing styles: phone browsers drop a swipe
  // when the page's scroll settings change under it.
  // On a short screen education scrolls inside itself, so that is let through while it can move.
  // "fits" limits touches to sideways ones (index.astro).
  const fit = () => education.classList.toggle("fits",
    !zoomed() && education.scrollHeight <= education.clientHeight + 1);
  const sizes = new ResizeObserver(fit);
  [education, ...education.children].forEach((el) => sizes.observe(el));
  window.visualViewport?.addEventListener("resize", fit);
  const canMove = (down: boolean, target: EventTarget | null) =>
    education.contains(target as Node) && (down
      ? education.scrollTop + education.clientHeight < education.scrollHeight - 1
      : education.scrollTop > 0);

  addEventListener("wheel", (e) => {
    if (!isVertical(e) || !onEducation()) return;
    if (!canMove(e.deltaY > 0, e.target)) e.preventDefault();
  }, { passive: false });

  let swipe: { x: number; y: number; left: number; locked: boolean; vertical?: boolean } | null = null;
  addEventListener("touchstart", (e) => {
    const { clientX: x, clientY: y } = e.touches[0];
    swipe = e.touches.length === 1 ? { x, y, left: track.scrollLeft, locked: onEducation() } : null;
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (!swipe?.locked || zoomed()) return;
    const dx = e.touches[0].clientX - swipe.x;
    const dy = e.touches[0].clientY - swipe.y;
    if (swipe.vertical === undefined && Math.max(Math.abs(dx), Math.abs(dy)) < 4) return;
    swipe.vertical ??= Math.abs(dy) > Math.abs(dx);
    if (swipe.vertical && !canMove(dy < 0, e.target) && e.cancelable) e.preventDefault();
  }, { passive: false });

  // Snapping should always finish a swipe. If a browser leaves one half way, finish it here.
  let rest = 0;
  const settle = () => {
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      const width = track.clientWidth;
      const left = track.scrollLeft;
      if (touching()) return;
      const last = swipe;
      swipe = null; // this swipe is over, however it ended
      if (left < 2 || left > width - 2) return;
      const from = last && last.left > width / 2 ? width : 0;
      const turned = Math.abs(left - from) > width * 0.15;
      if (last ? turned === (from === 0) : left > width / 2) go.education();
      else go.home();
    }, 160);
  };
  for (const type of ["touchend", "touchcancel"] as const)
    addEventListener(type, settle, { passive: true });
  track.addEventListener("scroll", settle, { passive: true });

  // Someone who left education another way (Tab, scrollbar) finds the name again when they come
  // back, unless they are tabbing back into education right now.
  addEventListener("scroll", () => {
    if (track.scrollLeft > 0 && scrollY >= opening.offsetHeight - 2 && !track.querySelector(":focus-visible"))
      showName();
  }, { passive: true });

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.shiftKey || scrollY > innerHeight / 2) return;
    // Command with up or down is Home and End on a Mac; its other shortcuts are not ours.
    const key = e.metaKey ? { ArrowUp: "Home", ArrowDown: "End" }[e.key] : e.key;
    if (!key) return;
    // On education, keys only move education itself.
    const step = { ArrowDown: 60, ArrowUp: -60, PageDown: 300, PageUp: -300, " ": 300, Home: -1e4, End: 1e4 }[key];
    if (step && onEducation()) education.scrollBy({ top: step, behavior: behavior() });
    else if (key === "ArrowRight") go.education();
    else if (key === "ArrowLeft") go.home();
    else return;
    e.preventDefault();
  });
}
