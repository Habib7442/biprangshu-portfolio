import { expect, test } from "@playwright/test";

test("home page, menus and phone bar work", async ({ page }, { project }) => {
  const phone = project.name === "phone";
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vastu Consultant in Silchar" }),
  ).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);

  const bar = page.getByRole("navigation", { name: "Book or message" });
  // Phones show one Book button at a time: the page's own, then the bar.
  const top = page.locator("header, [data-walk-section], .phone-bar");
  const books = top.getByRole("link", { name: /^Book/ }).filter({ visible: true });
  await expect(bar).toBeHidden();
  if (phone) await expect(books).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(bar).toBeVisible({ visible: phone });
  await expect(top.getByRole("link", { name: "Book a consultation" })).not.toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 0));

  // The same menu check covers the phone menu and the desktop services menu.
  const header = page.getByRole("banner");
  const toggle = header.locator("summary:visible");
  const service = header.getByRole("link", { name: "Home and flat" });
  await expect(service).toBeHidden();
  await toggle.click();
  await expect(service).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(service).toBeHidden();
  await expect(toggle).toBeFocused();

  // The page for checking styles must never be public.
  const styles = await page.goto("/dev/styles");
  expect(styles?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This room isn't in the plan.",
  );

  await page.goto("/book");
  await expect(bar).toBeHidden();
});

test("choosing a direction marks it and goes along to booking", async ({ page }) => {
  await page.goto("/");
  const compass = page.getByRole("group", { name: "Which way does your main door face?" });
  await expect(compass.getByRole("button")).toHaveCount(8);
  const book = page.locator("[data-walk-section]").getByRole("link", { name: "Book a consultation" });
  // East is only the starting picture, so booking must not hear about it.
  await expect(compass.getByRole("button", { pressed: true })).toHaveAccessibleName("East");
  await expect(book).toHaveAttribute("href", "/book");

  await compass.getByRole("button", { name: "West", exact: true }).click();
  await expect(compass.getByRole("button", { pressed: true })).toHaveAccessibleName("West");
  await expect(page.getByText("Main door faces west, Paschim")).toBeVisible();
  await expect(book).toHaveAttribute("href", "/book?facing=w");
});
