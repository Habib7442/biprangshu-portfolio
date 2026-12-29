import { expect, test, type Page } from "@playwright/test";

/** The still page must be whole: the drawing shows and the page isn't lengthened. */
async function expectStillPage(page: Page) {
  await page.mouse.wheel(0, 300);
  // Long enough for a walk to have replaced the drawing, if one was coming.
  await page.waitForTimeout(1500);
  await expect(page.locator("html")).not.toHaveAttribute("data-walk", /.*/);
  await expect(page.locator(".compass-drawing")).toBeVisible();
  await expect(page.getByText("Homes, shops, factories and plots.")).toBeVisible();
}

test("Reduce Motion gives the still page and never fetches the 3D file", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const scripts: Promise<string>[] = [];
  page.on("response", (response) => {
    if (response.request().resourceType() === "script") scripts.push(response.text());
  });
  await page.goto("/");
  await expectStillPage(page);
  const loaded = await Promise.all(scripts);
  expect(loaded.length).toBeGreaterThan(0);
  expect(loaded.some((code) => code.includes("WebGLRenderer"))).toBe(false);
});

test("the still page shows his portrait in the flat window", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let asked = 0;
  page.on("request", (request) => request.url().includes("portrait") && asked++);
  await page.goto("/");
  await page.waitForTimeout(1500);
  expect(asked, "the photo waits until it is needed").toBe(0);

  await page.getByRole("heading", { name: "Meet Biprangshu" }).scrollIntoViewIfNeeded();
  const portrait = page.getByRole("img", { name: "Biprangshu Bhattacharjee, vastu consultant" });
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toBeInViewport();
  await expect.poll(() => portrait.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: "Meet Biprangshu" })).toBeVisible();
  await expect(page.getByRole("link", { name: "About Biprangshu" })).toHaveAttribute("href", "/about");
});

test("a blocked 3D file leaves the still page working", async ({ page }) => {
  let blocked = 0;
  await page.route("**/*.js", async (route) => {
    const response = await route.fetch();
    if (!(await response.text()).includes("WebGLRenderer")) return route.fulfill({ response });
    blocked++;
    return route.abort();
  });
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("/");
  await expect.poll(() => blocked).toBeGreaterThan(0);
  await expectStillPage(page);
  expect(errors).toEqual([]);

  await page.getByRole("button", { name: "South", exact: true }).click();
  await expect(page.getByText("Main door faces south, Dakshin")).toBeVisible();
});

test("a page brought back from an old tab reloads once after an update", async ({ page }) => {
  const answer = await page.goto("/");
  expect(answer!.headers()["cache-control"]).toBe("public, max-age=0, must-revalidate");
  expect(answer!.headers()["x-build"]).toBeTruthy();

  let loads = 0;
  page.on("load", () => loads++);
  const comeBack = () =>
    page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await comeBack();
  await page.waitForTimeout(500);
  expect(loads).toBe(0);

  // From now on the server says that a newer build is live.
  await page.route("/", (route) =>
    route.request().method() === "HEAD"
      ? route.fulfill({ status: 200, headers: { "x-build": "newer" } })
      : route.continue(),
  );
  await comeBack();
  await expect.poll(() => loads).toBe(1);
  await comeBack();
  await page.waitForTimeout(500);
  expect(loads).toBe(1);
});
