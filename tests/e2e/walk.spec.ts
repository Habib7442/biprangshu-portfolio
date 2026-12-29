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
