// Dynamic story controls; the rest of the website is translated at build time.
const english = document.documentElement.lang === "en";
export const storyCopy = english
  ? {
      enable: "Enable animation",
      reduce: "Reduce motion",
      palettes: ["Sage & oak", "Terracotta & walnut", "Sand & light flooring"],
    }
  : {
      enable: "Animation aktivieren",
      reduce: "Bewegung reduzieren",
      palettes: ["Salbei & Eiche", "Terrakotta & Nussbaum", "Sand & heller Boden"],
    };
