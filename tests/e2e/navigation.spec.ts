import { expect, test } from "@playwright/test";

const appRoutes = [
  { label: "प्रशासक", path: "/admin" },
  { label: "स्टाफ", path: "/staff" },
  { label: "किसान", path: "/farmer" },
] as const;

test("public header navigation sends unauthenticated users to login with a return path", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("पशुपालन");

  const mainNav = page.getByRole("navigation", { name: "मुख्य नेभिगेसन" });
  await expect(mainNav).toBeVisible();

  for (const item of appRoutes) {
    await page.goto("/");
    await mainNav.getByRole("link", { name: item.label }).click();

    await expect(page).toHaveURL(
      (url) => url.pathname === "/login" && url.searchParams.get("next") === item.path,
    );
    await expect(page.getByRole("heading", { name: "लगइन" })).toBeVisible();
  }
});

test("sign-in, logo and not-found links keep public navigation working", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "लगइन", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "लगइन" })).toBeVisible();

  await page
    .getByRole("link", { name: /FEEDAX/ })
    .first()
    .click();
  await expect(page).toHaveURL("/");

  await page.goto("/this-e2e-route-does-not-exist");
  await expect(page.getByRole("heading", { name: "पृष्ठ भेटिएन" })).toBeVisible();
  await page.getByRole("link", { name: "गृहपृष्ठमा जानुहोस्" }).click();
  await expect(page).toHaveURL("/");
});
