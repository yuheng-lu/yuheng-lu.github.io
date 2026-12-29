// This is fine: while you are looking at another tab, this one says "brb" and the room catches fire.
const FIRE = "/favicon-fire.png";
const title = document.title;
const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
const calm = icon?.href;

// Loaded ahead of time, so the flames are there the moment the tab is left.
new Image().src = FIRE;

document.addEventListener("visibilitychange", () => {
  document.title = document.hidden ? "brb" : title;
  if (icon && calm) icon.href = document.hidden ? FIRE : calm;
});
