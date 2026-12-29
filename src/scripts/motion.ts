// Scroll choreography. Runs only while something is moving.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const all = (sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>(sel));

/** 0 is hairline, 1 is extra bold. */
const setWeight = (el: HTMLElement, t: number) => {
  el.style.fontWeight = String(Math.round(100 + 700 * t));
};

const INTRO = { stagger: 45, letter: 600 };

function start() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  reduced.addEventListener("change", () => location.reload());
  const panels = all("[data-panel]").map((el) => ({
    el,
    inners: all("[data-inner]", el),
    letters: all(".l", el),
    fills: all("[data-fill]", el),
  }));
  if (!panels.length || reduced.matches) return;

  // Tells the layout's fallback that the scripts arrived.
  document.documentElement.dataset.moving = "";
  document.documentElement.classList.add("motion");

  const track = document.querySelector<HTMLElement>("[data-track]")!;
  const born = performance.now();
  const introLength = panels[0].letters.length * INTRO.stagger + INTRO.letter;
  let frame = 0;
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

  function tick(now: number) {
    frame = 0;
    const vh = innerHeight;
    // Read everything first, then write, so the browser lays out once per frame.
    const tops = panels.map((p) => p.el.getBoundingClientRect().top);
    // 0 on the name, 1 on education.
    const aside = clamp(track.scrollLeft / track.clientWidth);

    panels.forEach((panel, i) => {
      // How far this page has arrived, and how far the next one has covered it.
      const enter = clamp(1 - tops[i] / vh);
      // The first tenth is ignored, so the scroll hint below does not disturb the page above.
      const cover = i + 1 < tops.length ? clamp((0.9 - tops[i + 1] / vh) / 0.9) : 0;
      if (enter === 0) return;

      // Weight sweeps through the name as the page lands and drains as it is covered.
      panel.letters.forEach((l, j) => {
        const at = j / panel.letters.length;
        // The first page is already there, so its name arrives on load instead.
        const rise = i === 0
          ? smooth(clamp((now - born - j * INTRO.stagger) / INTRO.letter))
          : smooth(clamp((enter - 0.25 - at * 0.35) / 0.4));
        const drain = smooth(clamp((Math.max(cover, i === 0 ? aside : 0) - at * 0.3) / 0.5));
        setWeight(l, rise * (1 - drain));
        if (i > 0) l.style.transform = rise < 1 ? `translateY(${((1 - rise) * 45).toFixed(2)}%)` : "";
      });

      // School names light up one after another as education slides in from the right.
      panel.fills.forEach((el, j) => {
        const step = 0.6 / panel.fills.length;
        el.style.setProperty("--p", clamp((aside - 0.35 - j * step) / step).toFixed(4));
      });

      const shift = cover > 0 ? `translateY(${(-cover * 18).toFixed(2)}vh)` : "";
      panel.inners.forEach((el) => { el.style.transform = shift; });
    });

    if (now - born < introLength) wake();
  }

  // Hint: while the visitor waits on the opening, education peeks in from the right, then
  // experience from below. Twice at most, and never again once they have moved either way.
  const HINT = { first: 2200, every: 9000, times: 2, length: 1400, gap: 1500 };
  const sides = all(":scope > *", track);
  const below = [panels[1].el, ...all("[data-lift]")];
  let hints = 0;
  let timer = setTimeout(hint, HINT.first);
  const still = () => scrollY <= 4 && track.scrollLeft <= 4 && !document.hidden;
  const peek = (els: HTMLElement[], to: string) => els.map((el) => el.animate([
    { translate: "0 0", easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    { translate: to, offset: 0.42 },
    { translate: to, offset: 0.58, easing: "cubic-bezier(0.6, 0, 0.3, 1)" },
    { translate: "0 0" },
  ], HINT.length));
  function hint() {
    if (still()) {
      hints++;
      // Snapping would chase the moving pages, so it waits until they are back.
      track.style.scrollSnapType = "none";
      peek(sides, "calc(-1 * min(26vw, 240px)) 0")[0].onfinish = () => { track.style.scrollSnapType = ""; };
      timer = setTimeout(() => {
        if (still()) peek(below, "0 calc(-1 * (var(--page-y) + 3.75rem))");
        if (hints < HINT.times) timer = setTimeout(hint, HINT.every);
      }, HINT.gap);
    } else timer = setTimeout(hint, HINT.every);
  }
  const moved = () => {
    if (scrollY <= 4 && track.scrollLeft <= 4) return;
    clearTimeout(timer);
    removeEventListener("scroll", moved);
    track.removeEventListener("scroll", moved);
  };
  addEventListener("scroll", moved, { passive: true });
  track.addEventListener("scroll", moved, { passive: true });

  // A page taller than the screen pins at its bottom edge, so nothing is cut off.
  const sizes = new ResizeObserver(() => {
    panels.forEach(({ el }) =>
      el.style.setProperty("--pin", `${Math.min(0, document.documentElement.clientHeight - el.offsetHeight)}px`));
    wake();
  });
  panels.forEach(({ el }) => sizes.observe(el));
  sizes.observe(document.documentElement);

  // Only the Tab key may scroll to a focused link. A click also focuses it, and moving the page
  // mid-click would lose the click; returning to this browser tab focuses the last link again.
  let tabbed = -Infinity;
  addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.ctrlKey && !e.metaKey) tabbed = performance.now();
  }, true);
  const onTab = (el: HTMLElement, run: () => void) => el.addEventListener("focusin", () => {
    if (performance.now() - tabbed < 300) requestAnimationFrame(run);
  });

  // Tabbing back to a link on a covered page brings that page back into view.
  // Waits a frame, because the browser does its own focus scrolling after this event.
  panels.forEach(({ el }, i) => onTab(el, () => {
    const next = panels[i + 1]?.el;
    if (!next || next.getBoundingClientRect().top > innerHeight * 0.5) return;
    // Where the page sits in the document when it is not pinned.
    el.style.position = "relative";
    el.style.top = "0";
    const natural = el.getBoundingClientRect().top + scrollY;
    el.style.position = el.style.top = "";
    scrollTo({ top: natural });
  }));

  // Last page: scrolling pulls one drop apart into two. It glides after the scroll and never overshoots.
  const end = document.querySelector<HTMLElement>("[data-end]")!;
  const drop = { at: 0, last: 0, frame: 0 };
  function flow(now: number) {
    const enter = clamp(1 - end.getBoundingClientRect().top / innerHeight);
    const goal = clamp((enter - 0.5) / 0.4);
    // Time-based, so it moves the same on 60 and 120 Hz screens.
    const dt = drop.last ? Math.min(0.05, (now - drop.last) / 1000) : 0.016;
    drop.last = now;
    drop.at += (goal - drop.at) * (1 - Math.exp(-10 * dt));
    const still = Math.abs(goal - drop.at) < 0.0005;
    if (still) Object.assign(drop, { at: goal, last: 0 });

    end.style.setProperty("--size", smooth(clamp(drop.at / 0.35)).toFixed(4));
    end.style.setProperty("--split", smooth(clamp((drop.at - 0.35) / 0.65)).toFixed(4));
    end.style.setProperty("--logo", smooth(clamp((drop.at - 0.75) / 0.25)).toFixed(4));
    drop.frame = still ? 0 : requestAnimationFrame(flow);
  }
  const pour = () => { if (!drop.frame) drop.frame = requestAnimationFrame(flow); };
  addEventListener("scroll", pour, { passive: true });
  addEventListener("resize", pour);
  pour();

  // Tabbing to the links goes to the last page, where they are fully formed.
  onTab(end, () => scrollTo({ top: document.documentElement.scrollHeight }));

  addEventListener("scroll", wake, { passive: true });
  track.addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  wake();
}

start();
