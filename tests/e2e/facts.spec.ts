import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const sections = ["Packages and fees", "Where he works", "Common questions", "Ready to have your space checked?"];

test("no sample is in the finished build", async ({ request }) => {
  test.skip(test.info().project.name !== "desktop", "the build is the same for both sizes");
  expect(await (await request.get("/")).text()).not.toMatch(/sample|TBD/i);
  // The folder of "npm run dev" lies in here too, and that one may have them.
  const files = ["static", "server"].flatMap((folder) =>
    readdirSync(join(".next", folder), { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && /\.(js|html|rsc|json|map)$/.test(file.name))
      .map((file) => join(file.parentPath, file.name)),
  );
  expect(files.length).toBeGreaterThan(10);
  for (const file of files) {
    expect(readFileSync(file, "utf8").includes("sample-content-never-in-production"), file).toBe(false);
  }
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the facts can be read, and the questions open", async ({ page }) => {
    await page.goto("/");
    for (const name of sections) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    await expect(page.getByText("₹25,000")).toBeVisible();
    const answer = page.getByText("Not usually. Practical corrections come first");
    await expect(answer).toBeHidden();
    await page.locator("summary", { hasText: "break walls" }).click();
    await expect(answer).toBeVisible();
  });
});

test("sections without content are hidden", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Packages and fees" })).toBeVisible();
  await expect(page.getByText("Vastu tip for today")).toHaveCount(0);
  await expect(page.getByText("What clients say")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Upcoming visits" })).toHaveCount(0);
});

test("the keyboard can skip the walk", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-walk", "on", { timeout: 20_000 });
  const skip = page.getByRole("link", { name: "Skip the walk" });
  await skip.focus();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");

  const heading = page.getByRole("heading", { name: "Packages and fees" });
  await expect(heading).toBeInViewport();
  const header = (await page.getByRole("banner").boundingBox())!;
  expect((await heading.boundingBox())!.y).toBeGreaterThan(header.y + header.height);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /^Book ?: Home and flat, online$/ })).toBeFocused();
});

test("the keyboard opens a question, and a whole city row is a link", async ({ page }) => {
  // The still page: drawing the walk would keep a test browser without a graphics chip busy.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("summary", { hasText: "break walls" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Not usually. Practical corrections come first")).toBeVisible();

  const row = page.getByRole("link", { name: /^Silchar\s*Office/ });
  const list = (await page.locator("#cities .rows").boundingBox())!;
  expect((await row.boundingBox())!.width).toBeGreaterThanOrEqual(list.width);
});
