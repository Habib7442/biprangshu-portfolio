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
  await expect(bar).toBeVisible({ visible: phone });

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
