import { expect, test } from "@playwright/test";

test("member login rejects an invalid email without calling the API", async ({ page }) => {
  const loginRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/auth/login")) loginRequests.push(request.url());
  });

  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByLabel(/email address/i).fill("not-an-email");
  await page.getByLabel(/^password$/i).fill("not-a-real-password");
  await page.getByRole("button", { name: /^sign in$/i }).click();

  await expect(page.getByText("Please enter a valid email address.", { exact: true })).toBeVisible();
  expect(loginRequests).toEqual([]);
});

test("member login requires a password without calling the API", async ({ page }) => {
  const loginRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/auth/login")) loginRequests.push(request.url());
  });

  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.getByLabel(/email address/i).fill("qa.member@example.com");
  await page.getByRole("button", { name: /^sign in$/i }).click();

  await expect(page.getByText("Please enter your password.", { exact: true })).toBeVisible();
  expect(loginRequests).toEqual([]);
});

test("unauthenticated visitors are redirected away from the member portal", async ({ page }) => {
  await page.goto("/portal", { waitUntil: "domcontentloaded" });
  await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.has("next"));
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("unauthenticated visitors are redirected away from the mentor portal", async ({ page }) => {
  await page.goto("/mentor", { waitUntil: "domcontentloaded" });
  await page.waitForURL((url) => url.pathname === "/login" && url.searchParams.has("next"));
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("unauthenticated visitors are redirected away from the admin portal", async ({ page }) => {
  await page.goto("/admin", { waitUntil: "domcontentloaded" });
  await page.waitForURL((url) => url.pathname === "/admin/login");
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
});
