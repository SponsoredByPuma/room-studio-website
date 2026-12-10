// Render the English sharing image from the actual translated page and 3D model.
// Start the built preview server before running this development-only script.
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
    : {}),
});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto("http://127.0.0.1:4173/en/index.html");
  await page.waitForSelector("#scene-shell.ready");
  await page.addStyleTag({ content: `
    .site-header, .story-copy, .story-bottom, .scene-note, .scene-tag,
    main > :not(.story), footer { display: none !important; }
    .story, .story-sticky { height: 630px; min-height: 0; }
    .story-sticky { top: 0; }
    .hero-heading { top: 155px; left: 55px; right: auto; width: 540px; text-align: left; }
    .hero-heading h1 { font-size: 72px; }
    .hero-heading p:not(.eyebrow) { font-size: 14px; }
    .hero-heading .eyebrow { justify-content: flex-start; }
    .scene-shell { top: 0 !important; left: 38% !important; right: -23% !important; bottom: 0 !important; }
  ` });
  await page.evaluate(() => new Promise((resolve) => {
    window.dispatchEvent(new Event("resize"));
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  }));
  await page.screenshot({
    path: fileURLToPath(new URL("../assets/images/social-preview-en.png", import.meta.url)),
    animations: "disabled",
  });
} finally {
  await browser.close();
}
