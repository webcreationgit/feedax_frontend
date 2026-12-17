import { expect, test } from "@playwright/test";

test("language switches between Nepali and English and persists across reloads", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "ne");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("पशुपालन");

  await page.getByRole("button", { name: "English" }).click();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Livestock and dairy management",
  );
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Livestock and dairy management",
  );
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("feedax.locale")))
    .toBe("en");

  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await page.getByRole("button", { name: "नेपाली" }).click();

  await expect(page.locator("html")).toHaveAttribute("lang", "ne");
  await expect(page.getByRole("heading", { name: "लगइन" })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.localStorage.getItem("feedax.locale")))
    .toBe("ne");
});
