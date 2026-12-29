// The site is a circle: after the last page comes the opening again. A stand-in for the opening
// waits below the last page, and the two big icons fly to their places in its corner. Once it
// has arrived, pages.ts swaps it for the real opening at the top, which looks exactly the same.
const opening = document.querySelector<HTMLElement>("[data-opening]");
const end = document.querySelector<HTMLElement>("[data-end]");

function build(opening: HTMLElement, end: HTMLElement) {
  const again = opening.cloneNode(false) as HTMLElement;
  again.removeAttribute("data-opening");
  again.classList.add("again");
  again.append(opening.querySelector(".hero")!.cloneNode(true));
  again.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  // Only a picture of the opening: hidden from keyboards, screen readers and page search.
  again.inert = true;
  again.setAttribute("aria-hidden", "true");
  document.body.append(again);

  const links = Array.from(end.querySelectorAll<HTMLElement>("a"));
  const places = Array.from(again.querySelectorAll<SVGElement>(".social svg"));
  let from = 0;
  let to = 1;
  let flights: { el: HTMLElement; x: number; y: number; dx: number; dy: number; scale: number }[] = [];
  let frame = 0;

  const centre = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, size: r.width };
  };
  const measure = () => {
    from = end.offsetTop;
    to = again.offsetTop;
    links.forEach((el) => { el.style.transform = ""; });
    flights = links.map((el, i) => {
      const a = centre(el.querySelector("svg")!);
      const b = centre(places[i]);
      return { el, x: a.x, y: a.y, dx: b.x - a.x, dy: b.y - to - (a.y - from), scale: b.size / a.size };
    });
    fly();
  };
  function fly() {
    frame = 0;
    const t = Math.min(1, Math.max(0, (scrollY - from) / (to - from)));
    const p = t * t * (3 - 2 * t);
    flights.forEach(({ el, dx, dy, scale }) => {
      // The page itself moves up by t; adding that back keeps the icons on their own path.
      el.style.transform = t === 0 ? "" :
        `translate(${dx * p}px, ${dy * p + t * (to - from)}px) scale(${1 + (scale - 1) * p})`;
    });
  }
  const sizes = new ResizeObserver(measure);
  [end, again, opening].forEach((el) => sizes.observe(el));
  addEventListener("scroll", () => { frame ||= requestAnimationFrame(fly); }, { passive: true });
  return again;
}

export const again =
  opening && end && !matchMedia("(prefers-reduced-motion: reduce)").matches ? build(opening, end) : null;
