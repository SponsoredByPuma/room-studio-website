import { test, expect } from "@playwright/test";

async function chapter(page, number) {
  await page.locator(`button[data-chapter="${number}"]`).click();
  await expect(page.locator("#apartment")).toHaveAttribute(
    "data-chapter",
    String(number),
    { timeout: 10000 },
  );
  if (number > 0) {
    await expect(page.locator(`[data-step="${number}"]`)).toHaveAttribute(
      "aria-hidden",
      "false",
      { timeout: 10000 },
    );
  }
}

test("the scroll story renders all chapters and reverses without errors", async ({
  page,
}) => {
  // This scenario compiles WebGL shaders and performs five real animated jumps.
  // Software rendering on CI needs a larger total budget than a single page test.
  test.setTimeout(60000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#scene-shell")).toHaveClass(/ready/);
  await page.evaluate(() => {
    window.storyBufferResizes = 0;
    new MutationObserver((changes) => {
      window.storyBufferResizes += changes.length;
    }).observe(document.querySelector("#apartment"), {
      attributes: true,
      attributeFilter: ["width", "height"],
    });
  });
  await expect(page.locator("h1")).toContainText("Dein Zuhause.");
  for (const step of [1, 2, 3, 4]) {
    await chapter(page, step);
    await expect(page.locator(`[data-step="${step}"]`)).toHaveAttribute(
      "aria-hidden",
      "false",
    );
  }
  await expect
    .poll(async () =>
      Number(await page.locator("#apartment").getAttribute("data-walk")),
    )
    .toBe(1);
  await chapter(page, 0);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect
    .poll(async () =>
      Number(await page.locator("#apartment").getAttribute("data-walk")),
    )
    .toBe(0);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.storyBufferResizes)).toBe(0);
});

test("headlines fit narrow screens with wider fallback fonts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/funktionen.html");
  // Linux and macOS choose different sans-serif fonts. A wider font reproduces
  // the long-word overflow even on a developer's Mac.
  await page.addStyleTag({ content: ":root { --sans: Verdana, sans-serif; }" });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const metrics = await page.locator("h1").evaluate((heading) => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      return {
        page: document.documentElement.scrollWidth,
        viewport: innerWidth,
        textRight: Math.max(
          ...[...range.getClientRects()].map((rect) => rect.right),
        ),
        headingRight: heading.getBoundingClientRect().right,
      };
    });
    expect(metrics.page).toBeLessThanOrEqual(metrics.viewport);
    expect(metrics.textRight).toBeLessThanOrEqual(metrics.headingRight + 1);
  }
});

test("material swatches change the selected finish", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#scene-shell")).toHaveClass(/ready/);
  await chapter(page, 3);
  await page
    .getByRole("button", { name: "Terrakotta und Nussbaum", exact: true })
    .click();
  await expect(page.locator("[data-palette-label]")).toHaveText(
    "Terrakotta & Nussbaum",
  );
  await expect(page.locator('[data-palette="1"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator('[data-palette="0"]')).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("reduced motion shows all content without the long sticky scroll", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".story")).toHaveClass(/static-story/);
  for (const step of [1, 2, 3, 4])
    await expect(page.locator(`[data-step="${step}"]`)).toHaveAttribute(
      "aria-hidden",
      "false",
    );
  expect(
    await page.locator(".story").evaluate((el) => el.offsetHeight),
  ).toBeLessThan(3000);
  await page
    .getByRole("button", { name: "Animation aktivieren", exact: true })
    .click();
  await expect(page.locator(".story")).not.toHaveClass(/static-story/);
});

test("failed WebGL falls back to a readable illustrated page", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/.test(type) ? null : original.call(this, type, ...args);
    };
  });
  await page.goto("/");
  await expect(page.locator(".story")).toHaveClass(/static-story/);
  await expect(page.locator(".scene-fallback")).toBeVisible();
  await expect(page.locator('[data-step="4"]')).toHaveAttribute(
    "aria-hidden",
    "false",
  );
});

test("every page fits the viewport and every local asset loads", async ({
  page,
}) => {
  const missing = [];
  page.on("response", (res) => {
    if (res.status() >= 400) missing.push(res.url());
  });
  for (const path of [
    "",
    "funktionen.html",
    "produkte.html",
    "about.html",
    "support.html",
    "datenschutz.html",
    "impressum.html",
    "nutzungsbedingungen.html",
    "404.html",
  ]) {
    await page.goto("/" + path);
    await expect(page.locator("main")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    ).toBe(true);
    expect(
      await page.locator("main").evaluate((main) => main.scrollWidth <= main.clientWidth),
      `${path}: content must fit even when the body clips horizontal overflow`,
    ).toBe(true);
  }
  expect(missing).toEqual([]);
});

test("product placeholders explain availability and restore focus after Escape", async ({
  page,
}) => {
  await page.goto("/produkte.html");
  for (const platform of ["ios", "mac"]) {
    const icon = page.locator(`.product-icon[data-product="${platform}"]`);
    await icon.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog")).toContainText(
      platform === "ios" ? "iPhone" : "Mac",
    );
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(icon).toBeFocused();
  }
});

test("support questions and navigation work with keyboard", async ({
  page,
  isMobile,
}) => {
  await page.goto("/support.html");
  const question = page.getByText("Brauche ich ein Konto oder eine Cloud?", {
    exact: true,
  });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.locator("details").filter({ has: question }),
  ).toHaveAttribute("open", "");
  if (isMobile) {
    await page
      .getByRole("button", { name: "Menü öffnen oder schließen" })
      .click();
    await expect(page.locator("#main-navigation")).toBeVisible();
  }
  await page
    .locator("#main-navigation")
    .getByRole("link", { name: "Funktionen", exact: true })
    .click();
  await expect(page).toHaveURL(/funktionen.html$/);
});

test("no JavaScript still exposes feature descriptions and product fallback", async ({
  browser,
  baseURL,
  viewport,
  isMobile,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport,
    isMobile,
  });
  const page = await context.newPage();
  await page.goto(baseURL + "/");
  await expect(
    page.getByRole("heading", {
      name: "Du hast es geplant. Jetzt geh hinein.",
    }),
  ).toBeVisible();
  await page.goto(baseURL + "/produkte.html");
  await page.locator(".product-icon").first().click();
  await expect(page).toHaveURL(/#verfuegbarkeit$/);
  await expect(
    page.getByText("Gute Räume brauchen etwas Zeit."),
  ).toBeInViewport();
  for (const path of ["support.html", "datenschutz.html", "impressum.html", "nutzungsbedingungen.html"]) {
    await page.goto(baseURL + "/room-studio-website/" + path);
    await expect(page.locator("main h1")).toBeVisible();
    for (const name of ["Support", "Datenschutz", "Impressum", "Nutzungsbedingungen"]) {
      await expect(page.locator("footer").getByRole("link", { name, exact: true })).toBeVisible();
    }
  }
  await page.goto(baseURL + "/room-studio-website/datenschutz.html");
  await page.getByRole("link", { name: "Daten löschen", exact: true }).click();
  await expect(page.locator("#loeschen")).toBeInViewport();
  await context.close();
});

test("GitHub project URLs and nested missing pages resolve local assets", async ({
  page,
}) => {
  await page.goto("/room-studio-website/");
  await expect(page.locator("#scene-shell")).toHaveClass(/ready/);
  const response = await page.goto("/room-studio-website/nonexistent/nested/page");
  expect(response.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Hier ist noch Platz für Ideen." }),
  ).toBeVisible();
  expect(
    await page
      .locator(".site-header")
      .evaluate((el) => getComputedStyle(el).position),
  ).toBe("sticky");
  await page.getByRole("link", { name: "Zur Startseite ↗" }).click();
  await expect(page).toHaveURL(/\/room-studio-website\/index.html$/);
  await expect(page.locator("#scene-shell")).toHaveClass(/ready/);
});

test("small wheel inputs advance the story and reverse without being intercepted", async ({ page, isMobile }) => {
  test.skip(isMobile, "Wheel input is a desktop interaction");
  await page.goto("/");
  await expect(page.locator("#scene-shell")).toHaveClass(/ready/);
  await page.mouse.move(700, 500);
  const progress = () => page.locator("#story-progress").evaluate(el => parseFloat(el.style.width));
  const initial = await progress();
  await page.mouse.wheel(0, 8);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect.poll(progress).toBeGreaterThan(initial);
  const position = await page.evaluate(() => scrollY);
  await expect.poll(async () => page.evaluate(() => {
    const story = document.querySelector(".story");
    const header = document.querySelector(".site-header").offsetHeight;
    const wanted = (header - story.getBoundingClientRect().top) /
      (story.offsetHeight - (innerHeight - header));
    return Math.abs(parseFloat(document.querySelector("#story-progress").style.width) / 100 - wanted);
  })).toBeLessThan(0.00001);
  await page.mouse.wheel(0, -4);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(position);
});
