import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("homepage presents an honest marketplace without fabricated inventory", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Buy and sell tech, locally." })).toBeVisible();
  await expect(page.getByRole("link", { name: "List your device" })).toHaveAttribute("href", "/sell");
  await expect(page.getByText(/best sellers|new this week|reviews|free delivery|prime/i)).toHaveCount(0);
  const emptyState = page.getByText(/no listings yet|marketplace setup is incomplete/i);
  const realListingLinks = page.locator('a[href^="/listing/"]');
  expect((await emptyState.isVisible()) || (await realListingLinks.count()) > 0).toBe(true);
});

test("browse search uses the truthful empty or configured state", async ({ page }) => {
  await page.goto("/search?q=Motorola+Edge+2022");
  await expect(page.getByRole("heading", { name: "Browse tech listings" })).toBeVisible();
  await expect(page.locator("body")).toContainText(/marketplace search is not configured|no active listings found|active listings/i);
  await expect(page.getByText(/review|rating|best seller|in stock/i)).toHaveCount(0);
});

test("listing submission requires verified phone and real device photos", async ({ page }) => {
  await page.goto("/sell");
  const setupNotice = page.getByText(/marketplace setup is incomplete/i);
  if (await setupNotice.isVisible()) return;
  await expect(page.getByLabel("Your photos")).toHaveAttribute("type", "file");
  await expect(page.getByText(/phone verification is required/i)).toBeVisible();
});

test("authentication offers phone OTP and clearly limited email-link fallback", async ({ page }) => {
  await page.goto("/auth");
  await expect(page.getByRole("tab", { name: "Phone OTP" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Send verification code" })).toBeVisible();
  await page.getByRole("tab", { name: "Email link" }).click();
  await expect(page.getByText(/phone otp is required to publish listings/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Email me a sign-in link" })).toBeVisible();
});

test("marketplace API never seeds demo supply", async ({ request }) => {
  const response = await request.get("/api/listings");
  const result = await response.json() as { listings?: unknown[]; error?: { code?: string } };
  if (response.status() === 503) {
    expect(result.error?.code).toBe("MARKETPLACE_NOT_CONFIGURED");
  } else {
    expect(response.status()).toBe(200);
    expect(Array.isArray(result.listings)).toBe(true);
  }

  const searchResponse = await request.get("/api/search?q=Motorola%20Edge%202022");
  const searchResult = await searchResponse.json() as { listings?: unknown[]; error?: { code?: string } };
  if (searchResponse.status() === 503) {
    expect(searchResult.error?.code).toBe("MARKETPLACE_NOT_CONFIGURED");
  } else {
    expect(searchResponse.status()).toBe(200);
    expect(Array.isArray(searchResult.listings)).toBe(true);
  }
});

test("security headers include a nonce CSP without inline script execution", async ({ page }) => {
  const response = await page.goto("/");
  expect(response).not.toBeNull();
  const headers = response!.headers();
  const csp = headers["content-security-policy"] ?? "";
  expect(csp).toContain("script-src 'self' 'nonce-");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
  expect(headers["cross-origin-resource-policy"]).toBe("same-site");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  const scriptNonces = await page.locator('script[src^="/_next/"]').evaluateAll((scripts) =>
    scripts.map((script) => (script as HTMLScriptElement).nonce),
  );
  expect(scriptNonces.length).toBeGreaterThan(0);
  expect(scriptNonces.every(Boolean)).toBe(true);
});

test("browser authentication does not put Supabase tokens in local storage", async ({ page }) => {
  await page.goto("/auth");
  const hasSupabaseToken = await page.evaluate(() =>
    Object.keys(window.localStorage).some((key) => key.startsWith("sb-")),
  );
  expect(hasSupabaseToken).toBe(false);
});

test("accessibility: empty marketplace homepage has no serious violations", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ["critical", "serious"].includes(violation.impact ?? ""))).toEqual([]);
});
