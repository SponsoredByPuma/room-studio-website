import { test, expect } from "@playwright/test";

const englishPages = {
  "index.html": "Your home. Reimagined.",
  "funktionen.html": "More possibilities. In every room.",
  "produkte.html": "Capture here. Imagine more there.",
  "about.html": "Good ideas need room.",
  "support.html": "A little help. A lot more room.",
  "datenschutz.html": "Privacy.",
  "impressum.html": "Legal notice.",
  "nutzungsbedingungen.html": "Terms of use.",
  "404.html": "There is still room for ideas.",
};

test("all English pages load with translated content and working project links", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 844 });
  const missing = [];
  const errors = [];
  page.on("response", (response) => {
    if (response.status() >= 400) missing.push(response.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [name, heading] of Object.entries(englishPages)) {
    await page.goto(`/room-studio-website/en/${name}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toHaveText(heading, { useInnerText: true });
    await expect(page.locator('[data-language="en"]')).toHaveAttribute("aria-current", "true");
    await expect(page.locator('[data-language="de"]')).not.toHaveAttribute("aria-current");
    for (const label of ["Support", "Privacy", "Legal notice", "Terms of use"]) {
      await expect(page.locator("footer").getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    const internalLinks = await page.locator("main a, footer a, #main-navigation a").evaluateAll((links) =>
      links.map((link) => new URL(link.href)).filter((url) => url.origin === location.origin).map((url) => url.pathname),
    );
    expect(internalLinks.filter((path) => path.endsWith(".html")).every((path) => path.startsWith("/room-studio-website/en/"))).toBe(true);
    expect(await page.locator("main").evaluate((main) => main.scrollWidth <= main.clientWidth), name).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name).toBe(true);
  }
  expect(missing).toEqual([]);
  expect(errors).toEqual([]);
});

test("language links keep the current page and section and navigation keeps the language", async ({ page }) => {
  for (const prefix of ["/", "/room-studio-website/"]) {
    await page.goto(`${prefix}produkte.html#mac`);
    await page.getByRole("link", { name: "English", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${prefix}en/produkte\\.html#mac$`));
    await expect(page.locator("#mac")).toBeInViewport();
    await page.getByRole("link", { name: "Mac support", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${prefix}en/support\\.html#mac$`));
    await page.getByRole("link", { name: "Deutsch", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${prefix}support\\.html#mac$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await page.getByRole("link", { name: "Daten löschen", exact: true }).click();
    await expect(page.getByRole("link", { name: "English", exact: true })).toHaveAttribute("href", /en\/support\.html#daten-loeschen$/);
  }
});

test("English interactive labels and product dialogs stay in English", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/index.html");
  await expect(page.locator("#scene-shell")).toHaveClass(/ready/);
  await page.getByRole("button", { name: "Terracotta and walnut", exact: true }).click();
  await expect(page.locator("[data-palette-label]")).toHaveText("Terracotta & walnut");
  await page.getByRole("button", { name: "Enable animation", exact: true }).click();
  await expect(page.getByRole("button", { name: "Reduce motion", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Reduce motion", exact: true }).click();
  await expect(page.getByRole("button", { name: "Enable animation", exact: true })).toBeVisible();
  await page.goto("/en/produkte.html");
  await page.locator('.product-icon[data-product="ios"]').click();
  await expect(page.getByRole("dialog")).toContainText("A home on your iPhone");
  await expect(page.getByRole("dialog")).toContainText("Room Studio is in development.");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.locator('.product-icon[data-product="ios"]')).toBeFocused();
});

test("language control fits narrow screens and remains outside the mobile menu", async ({ page }) => {
  for (const locale of ["", "en/"]) {
    await page.goto(`/${locale}support.html`);
    for (const width of [320, 390, 700, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      for (const name of ["Deutsch", "English"]) {
        const link = page.getByRole("link", { name, exact: true });
        await expect(link).toBeInViewport();
        expect(await link.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          return rect.left >= 0 && rect.right <= innerWidth;
        }), `${locale} ${name} at ${width}px`).toBe(true);
      }
      expect(await page.locator(".nav-shell").evaluate((nav) => nav.scrollWidth <= nav.clientWidth), `${locale} at ${width}px`).toBe(true);
    }
  }
});

test("language switching and English legal pages work without JavaScript", async ({ browser, baseURL, viewport, isMobile }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport, isMobile, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(baseURL + "/room-studio-website/produkte.html");
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/room-studio-website\/en\/produkte.html$/);
  await page.locator(".product-icon").first().click();
  await expect(page.getByText("Good rooms take a little time.")).toBeInViewport();
  for (const name of ["Privacy", "Legal notice", "Terms of use", "Support"]) {
    await page.locator("footer").getByRole("link", { name, exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.getByRole("link", { name: "Deutsch", exact: true }).click();
  await expect(page).toHaveURL(/\/room-studio-website\/support.html$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
  await context.close();
});
