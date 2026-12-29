// Whether any finger is on the screen. Listens in the capture phase, so it is up to date
// before other scripts hear about the same touch.
let fingers = 0;
for (const type of ["touchstart", "touchend", "touchcancel"] as const)
  addEventListener(type, (e) => { fingers = e.touches.length; }, { capture: true, passive: true });

export const touching = () => fingers > 0;
