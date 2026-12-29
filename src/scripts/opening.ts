// The opening is two pages side by side: the name, and education to its right.
// Swiping and trackpads work natively; this adds the labels, arrow keys and smooth movement.
const opening = document.querySelector<HTMLElement>("[data-opening]");
const track = opening?.querySelector<HTMLElement>("[data-track]");

const education = track?.querySelector<HTMLElement>("#education");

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

  // Education is a side room: the way down is only open from the name.
  const lock = () => {
    const aside = track.scrollLeft > track.clientWidth / 2;
    const here = scrollY < innerHeight / 2;
    document.documentElement.classList.toggle("aside", aside && here);
    // Someone who left by keyboard finds the name again when they come back up.
    if (aside && scrollY >= opening.offsetHeight - 2 && !track.contains(document.activeElement))
      track.scrollTo({ left: 0, behavior: "instant" });
  };
  track.addEventListener("scroll", lock, { passive: true });
  addEventListener("scroll", lock, { passive: true });
  lock();

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || scrollY > innerHeight / 2) return;
    // Browsers let keys move a locked page, so on education they only move education itself.
    const step = { ArrowDown: 60, ArrowUp: -60, PageDown: 300, PageUp: -300, " ": 300, Home: -1e4 }[e.key];
    if (step && document.documentElement.classList.contains("aside")) {
      education.scrollBy({ top: step, behavior: behavior() });
    } else if (e.key === "ArrowRight") go.education();
    else if (e.key === "ArrowLeft") go.home();
    else return;
    e.preventDefault();
  });
}
