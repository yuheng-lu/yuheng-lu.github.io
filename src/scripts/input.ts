// Small questions about input that several scripts ask.

// Listens in the capture phase, so it is up to date before other scripts hear of the same touch.
let fingers = 0;
for (const type of ["touchstart", "touchend", "touchcancel"] as const)
  addEventListener(type, (e) => { fingers = e.touches.length; }, { capture: true, passive: true });

/** Any finger is on the screen. */
export const touching = () => fingers > 0;

/** Pinch-zoomed in: scrolling then moves the view around the page, and must be left alone. */
export const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;
// Snapping would pull the view back (global.css).
window.visualViewport?.addEventListener("resize", () =>
  document.documentElement.classList.toggle("zoomed", zoomed()));

/** A plain up or down scroll: not a pinch, not sideways (Shift makes a mouse wheel sideways). */
export const isVertical = (e: WheelEvent) =>
  !e.ctrlKey && !e.shiftKey && !zoomed() && Math.abs(e.deltaY) > Math.abs(e.deltaX);
