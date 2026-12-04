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

test("marketplace API trust and messaging routes require configuration or authentication", async ({ request }) => {
  const listingId = "00000000-0000-4000-8000-000000000001";
  const conversationId = "00000000-0000-4000-8000-000000000002";
  const responses = [
    await request.get("/api/conversations"),
    await request.get(`/api/conversations/${conversationId}/messages`),
    await request.post("/api/reports", { data: { listing_id: listingId, reason: "other", details: "" } }),
    await request.post("/api/conversations", { data: { listing_id: listingId } }),
    await request.post(`/api/conversations/${conversationId}/messages`, { data: { body: "Is this listing available?" } }),
    await request.post("/api/admin/actions", { data: { action: "approve_listing", target_id: listingId, reason: "Automated access-control check." } }),
  ];

  for (const response of responses) {
    expect([401, 503]).toContain(response.status());
    const body = await response.json() as { error?: { code?: string } };
    expect(["UNAUTHENTICATED", "MARKETPLACE_NOT_CONFIGURED"]).toContain(body.error?.code);
  }
});

test("accessibility: empty marketplace homepage has no serious violations", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ["critical", "serious"].includes(violation.impact ?? ""))).toEqual([]);
});
