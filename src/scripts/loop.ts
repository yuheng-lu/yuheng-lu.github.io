// The site is a circle: after the last page comes the opening again. A stand-in for the opening
// waits below the last page. Once it has arrived, pages.ts swaps it for the real opening at the
// top, which looks exactly the same.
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

  // Phone toolbars come and go, and some browsers report the screen shorter than it gets.
  // Remember the tallest it has been, so a page is never shorter than the screen. With a mouse
  // there are no such toolbars, and a window made shorter really is shorter.
  const phone = matchMedia("(pointer: coarse)");
  let width = 0;
  let tall = 0;
  const fit = () => {
    if (innerWidth !== width || !phone.matches) tall = 0;
    width = innerWidth;
    if (innerHeight <= tall) return;
    tall = innerHeight;
    document.documentElement.style.setProperty("--tall", `${tall}px`);
  };
  addEventListener("resize", fit);
  fit();

  // Nothing of it shows while the last page rests; it fades in as it starts to rise.
  let frame = 0;
  const show = () => {
    frame = 0;
    const t = (scrollY - end.offsetTop) / (again.offsetTop - end.offsetTop);
    again.style.opacity = String(Math.min(1, Math.max(0, (t - 0.1) / 0.2)));
  };
  addEventListener("scroll", () => { frame ||= requestAnimationFrame(show); }, { passive: true });
  show();
  return again;
}

export const again =
  opening && end && !matchMedia("(prefers-reduced-motion: reduce)").matches ? build(opening, end) : null;
