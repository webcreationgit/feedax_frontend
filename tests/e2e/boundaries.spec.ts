import { expect, test } from "@playwright/test";

test("root loading boundary is visible while a slow route streams", async ({ page }) => {
  const navigation = page.goto("/design-system/boundaries/loading", {
    waitUntil: "commit",
  });

  await expect(page.getByRole("status")).toContainText("लोड हुँदैछ…");
  await navigation;

  await expect(
    page.getByRole("heading", { name: "Loading boundary probe" }),
  ).toBeVisible();
});

test("root error boundary renders the shared recovery state", async ({ page }) => {
  await page.goto("/design-system/boundaries/error");

  await expect(page.getByText("केही गडबड भयो")).toBeVisible();
  await expect(page.getByRole("button", { name: "पुनः प्रयास" })).toBeVisible();

  await page.getByRole("button", { name: "पुनः प्रयास" }).click();
  await expect(page.getByText("केही गडबड भयो")).toBeVisible();
});
