import {
  clamp,
  smooth,
  mix,
  followProgress,
  chapterAt,
  chapterStops,
  timelineAt,
} from "./timeline.js";
import { storyCopy } from "./localized-copy.js";
const story = document.querySelector(".story");
const shell = document.querySelector("#scene-shell");
const canvas = document.querySelector("#apartment");
const copies = [...document.querySelectorAll("[data-step]")];
const heroes = [...document.querySelectorAll("[data-hero]")];
const chapters = [...document.querySelectorAll("[data-chapter]")];
const motionButton = document.querySelector("#motion-toggle");
const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduced = preference.matches;
let fallback = false,
  engine = null,
  visible = true,
  frame = 0,
  current = 0,
  wanted = 0,
  palette = 0;
let lastTimestamp = 0,
  lastChapter = -1;
const isStatic = () => reduced || fallback;

function applyMode() {
  story.classList.toggle("static-story", isStatic());
  motionButton.setAttribute("aria-pressed", String(reduced));
  motionButton.textContent = reduced
    ? `${storyCopy.enable} ↗`
    : `${storyCopy.reduce} Ⅱ`;
  motionButton.setAttribute(
    "aria-label",
    reduced ? storyCopy.enable : storyCopy.reduce,
  );
  motionButton.hidden = fallback;
  copies.forEach((copy) => {
    copy.inert = !isStatic();
    copy.setAttribute("aria-hidden", String(!isStatic()));
  });
  measure();
  schedule();
}
function measure() {
  const header = document.querySelector(".site-header").offsetHeight;
  const range = story.offsetHeight - (window.innerHeight - header);
  wanted = isStatic()
    ? 0
    : clamp((header - story.getBoundingClientRect().top) / range);
}
function paint(progress) {
  if (isStatic()) {
    shell.style.left = "";
    shell.style.right = "";
    shell.style.top = "";
    shell.style.bottom = "";
    engine?.render(0, palette, true);
    return;
  }
  const state = timelineAt(progress),
    narrow = window.innerWidth <= 700;
  const heroOpacity = 1 - smooth(0.065, 0.155, progress);
  heroes.forEach((element) => {
    element.style.opacity = heroOpacity;
    element.style.transform = `translateY(${-smooth(0.055, 0.16, progress) * 26}px)`;
  });
  const frameShift = state.framing;
  // Keep the scene and copy apart on desktop; stack them on smaller screens.
  shell.style.left = narrow
    ? "-17%"
    : `${mix(0, 44, frameShift) * (1 - state.walk)}%`;
  shell.style.right = narrow ? "-17%" : "0";
  shell.style.top = narrow
    ? `${mix(29, 37, frameShift) * (1 - state.walk)}%`
    : `${mix(32, 4, frameShift) * (1 - state.walk)}%`;
  shell.style.bottom = narrow ? "5%" : `${mix(2, 0, state.walk)}%`;
  const edges = [
    [0.155, 0.19, 0.325, 0.365],
    [0.365, 0.4, 0.52, 0.555],
    [0.555, 0.595, 0.745, 0.785],
    [0.785, 0.845, 1.1, 1.2],
  ];
  copies.forEach((copy, i) => {
    const [start, inEnd, outStart, end] = edges[i];
    const opacity =
      smooth(start, inEnd, progress) * (1 - smooth(outStart, end, progress));
    copy.style.opacity = opacity;
    copy.style.transform = `translateY(${(1 - opacity) * 20}px)`;
    copy.classList.toggle("active", opacity > 0.01);
    const hidden = opacity < 0.5;
    copy.inert = hidden;
    copy.setAttribute("aria-hidden", String(hidden));
  });
  if (state.chapter !== lastChapter) {
    chapters.forEach((button, index) => {
      if (index === state.chapter) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    lastChapter = state.chapter;
  }
  document.querySelector("#story-progress").style.width = `${progress * 100}%`;
  canvas.dataset.chapter = String(chapterAt(progress));
  canvas.dataset.walk = state.walk.toFixed(3);
  engine?.render(progress, palette);
}
function tick(timestamp) {
  frame = 0;
  if (!visible || document.hidden) return;
  const delta = lastTimestamp ? timestamp - lastTimestamp : 16.7;
  lastTimestamp = timestamp;
  current = isStatic() ? 0 : followProgress(current, wanted, delta);
  if (Math.abs(current - wanted) < 0.00008) current = wanted;
  paint(current);
  if (Math.abs(current - wanted) > 0.00008) schedule();
  else lastTimestamp = 0;
}
function schedule() {
  if (!frame && visible && !document.hidden)
    frame = requestAnimationFrame(tick);
}
window.addEventListener(
  "scroll",
  () => {
    measure();
    schedule();
  },
  { passive: true },
);
window.addEventListener(
  "resize",
  () => {
    measure();
    schedule();
  },
  { passive: true },
);
document.addEventListener("visibilitychange", () => {
  lastTimestamp = 0;
  if (!document.hidden) {
    measure();
    schedule();
  }
});
if ("IntersectionObserver" in window)
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        lastTimestamp = 0;
        measure();
        current = wanted;
        schedule();
      }
    },
    { rootMargin: "150px" },
  ).observe(story);
preference.addEventListener("change", (event) => {
  reduced = event.matches;
  applyMode();
});
motionButton.addEventListener("click", () => {
  // Reset at the visible beginning so switching modes does not strand the reader far down the document.
  reduced = !reduced;
  applyMode();
  window.scrollTo({ top: story.offsetTop - 76, behavior: "instant" });
  measure();
  current = wanted;
  schedule();
});
chapters.forEach((button) =>
  button.addEventListener("click", () => {
    const header = document.querySelector(".site-header").offsetHeight;
    const range = story.offsetHeight - (window.innerHeight - header);
    window.scrollTo({
      top:
        story.offsetTop -
        header +
        chapterStops[Number(button.dataset.chapter)] * range,
      behavior: preference.matches ? "instant" : "smooth",
    });
  }),
);
document.querySelector(".scroll-cue").addEventListener("click", (event) => {
  if (isStatic()) return;
  event.preventDefault();
  chapters[1].click();
});
document.querySelectorAll("[data-palette]").forEach((button) =>
  button.addEventListener("click", () => {
    palette = Number(button.dataset.palette);
    document.querySelectorAll("[data-palette]").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    document.querySelector("[data-palette-label]").textContent =
      storyCopy.palettes[palette];
    schedule();
  }),
);
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  fallback = true;
  shell.classList.remove("ready");
  applyMode();
});
canvas.addEventListener("webglcontextrestored", () => window.location.reload());
applyMode();
try {
  const { createApartment } = await import("./apartment.js");
  engine = createApartment(canvas);
  current = wanted;
  paint(current);
  shell.classList.add("ready");
  schedule();
} catch (error) {
  fallback = true;
  shell.classList.remove("ready");
  applyMode();
  console.info("Room Studio: statische Ansicht aktiv.", error.message);
}
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    if (frame) cancelAnimationFrame(frame);
    engine?.dispose();
  }
});
