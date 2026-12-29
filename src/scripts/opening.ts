// The opening is two pages side by side: the name, and education to its right.
// Swiping and trackpads work natively; this adds the labels, arrow keys and smooth movement.
const opening = document.querySelector<HTMLElement>("[data-opening]");
const track = opening?.querySelector<HTMLElement>("[data-track]");

if (opening && track) {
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

  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || scrollY > innerHeight / 2) return;
    if (e.key === "ArrowRight") go.education();
    else if (e.key === "ArrowLeft") go.home();
    else return;
    e.preventDefault();
  });
}
