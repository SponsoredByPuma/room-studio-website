import { siteConfig } from "./config.js";

// The locale lives in the URL; no cookie or browser storage is needed.
// Both language pages share anchor IDs, so section links survive switching.
function preserveLanguageSection() {
  document.querySelectorAll("[data-language]").forEach((link) => {
    const target = new URL(link.href);
    target.hash = window.location.hash;
    link.href = target.href;
  });
}
preserveLanguageSection();
window.addEventListener("hashchange", preserveLanguageSection);

const menu = document.querySelector("[data-menu]");
const nav = document.querySelector(".nav-links");
menu?.addEventListener("click", () => {
  const expanded = menu.getAttribute("aria-expanded") !== "true";
  menu.setAttribute("aria-expanded", String(expanded));
  nav.classList.toggle("is-open", expanded);
});
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    menu?.getAttribute("aria-expanded") === "true"
  ) {
    menu.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    menu.focus();
  }
});

document.querySelectorAll("[data-product]").forEach((link) => {
  const url =
    link.dataset.product === "ios"
      ? siteConfig.iosStoreURL
      : siteConfig.macStoreURL;
  if (url && /^https:\/\/apps\.apple\.com\//.test(url)) link.href = url;
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll("[data-reveal]").forEach((element) => {
    element.classList.add("will-reveal");
    observer.observe(element);
  });
}
