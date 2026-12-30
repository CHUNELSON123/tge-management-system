import { expect, test } from "@playwright/test";

const publicRoutes = [
  { path: "/", name: "home" },
  { path: "/about", name: "about" },
  { path: "/programmes", name: "programmes" },
  { path: "/events", name: "events" },
  { path: "/login", name: "login" },
];

for (const route of publicRoutes) {
  test(`public ${route.name} route loads without a server error (${route.path})`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
    expect(response, "Navigation should produce an HTTP response").not.toBeNull();
    expect(response!.status(), `Unexpected HTTP status for ${route.path}`).toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("body")).not.toBeEmpty();
    expect(pageErrors, "The page raised uncaught browser exceptions").toEqual([]);
  });
}

test("homepage has a document title and a usable main landmark", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(/The Green Entrepreneur|TGE/i);
  await expect(page.locator("main").first()).toBeVisible();
});

test("login page exposes a sign-in heading and login form", async ({ page }) => {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /sign in/i }).first()).toBeVisible();
  await expect(page.locator("form").first()).toBeVisible();
});
