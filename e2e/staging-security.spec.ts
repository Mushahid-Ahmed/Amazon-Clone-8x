import { createHash, randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { expect, request as playwrightRequest, test, type APIRequestContext } from "@playwright/test";
import sharp from "sharp";

type Credentials = { email: string; password: string };
type StagingUser = { context: APIRequestContext; user: User };

const stagingVariables = [
  "STAGING_BASE_URL",
  "STAGING_PROJECT_REF",
  "STAGING_CONFIRM_NON_PRODUCTION",
  "STAGING_SUPABASE_URL",
  "STAGING_SUPABASE_ANON_KEY",
  "STAGING_SUPABASE_SERVICE_ROLE_KEY",
  "STAGING_USER_A_EMAIL",
  "STAGING_USER_A_PASSWORD",
  "STAGING_USER_B_EMAIL",
  "STAGING_USER_B_PASSWORD",
  "STAGING_UNVERIFIED_EMAIL",
  "STAGING_UNVERIFIED_PASSWORD",
  "STAGING_ADMIN_EMAIL",
  "STAGING_ADMIN_PASSWORD",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
] as const;

const missingStagingVariables = stagingVariables.filter((name) => !process.env[name]);

async function signIn(credentials: Credentials): Promise<StagingUser> {
  const supabaseUrl = process.env.STAGING_SUPABASE_URL!;
  const anonKey = process.env.STAGING_SUPABASE_ANON_KEY!;
  const cookieJar = new Map<string, { value: string; options: { httpOnly?: boolean; secure?: boolean; sameSite?: string } }>();
  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookieOptions: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
    cookies: {
      getAll: () => [...cookieJar.entries()].map(([name, cookie]) => ({ name, value: cookie.value })),
      setAll: (cookies) => {
        for (const cookie of cookies) {
          if (cookie.value) cookieJar.set(cookie.name, { value: cookie.value, options: cookie.options });
          else cookieJar.delete(cookie.name);
        }
      },
    },
  });
  const { data, error } = await supabase.auth.signInWithPassword(credentials);
  if (error || !data.user) throw new Error("Could not sign into the configured staging test account.");

  const tokenCookies = [...cookieJar.entries()].filter(([name]) => name.includes("-auth-token"));
  expect(tokenCookies.length).toBeGreaterThan(0);
  for (const [, cookie] of tokenCookies) {
    expect(cookie.options.httpOnly).toBe(true);
    expect(cookie.options.secure).toBe(true);
    expect(String(cookie.options.sameSite).toLowerCase()).toBe("lax");
  }
  const cookieHeader = [...cookieJar.entries()].map(([name, cookie]) => `${name}=${cookie.value}`).join("; ");
  const context = await playwrightRequest.newContext({
    baseURL: process.env.STAGING_BASE_URL,
    extraHTTPHeaders: { Cookie: cookieHeader },
  });
  return { context, user: data.user };
}

async function uploadImage(
  context: APIRequestContext,
  color: { r: number; g: number; b: number },
  cleanupImages: string[],
) {
  const image = await sharp({
    create: { width: 48, height: 48, channels: 3, background: color },
  }).jpeg().withExif({
    IFD0: { Make: "TechDrop staging fixture" },
    IFD2: { GPSLatitude: "24/1,51/1,0/1", GPSLatitudeRef: "N" },
  }).toBuffer();
  const signResponse = await context.post("/api/uploads/sign", {
    data: { content_type: "image/jpeg", size: image.byteLength },
  });
  expect(signResponse.status()).toBe(200);
  const signed = await signResponse.json() as { path: string; upload_url: string };
  cleanupImages.push(signed.path);
  const uploadResponse = await fetch(signed.upload_url, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
    body: image,
  });
  expect(uploadResponse.ok).toBe(true);
  const finalizeResponse = await context.post("/api/uploads/finalize", { data: { path: signed.path } });
  expect(finalizeResponse.status()).toBe(200);
  const finalized = await finalizeResponse.json() as { path: string };
  cleanupImages.push(finalized.path);
  return { path: finalized.path, stagedPath: signed.path };
}

async function createListing(
  context: APIRequestContext,
  model: string,
  color: { r: number; g: number; b: number },
  cleanupImages: string[],
): Promise<{ id: string; imagePath: string; stagedPath: string }> {
  const image = await uploadImage(context, color, cleanupImages);
  const response = await context.post("/api/listings", {
    data: {
      brand: model.startsWith("Edge") ? "Motorola" : model.startsWith("Galaxy") ? "Samsung" : model.startsWith("Hot") ? "Infinix" : "TestBrand",
      model,
      category: "Phones",
      subcategory: "Smartphone",
      variant: "128 GB",
      condition: "Good",
      price_pkr: 25000,
      city: "Karachi",
      area: "Staging test area",
      pta_status: "Unknown",
      imei_last_four: "",
      seller_notes: `Staging-only temporary fixture ${randomUUID()}`,
      images: [image.path],
    },
  });
  expect(response.status()).toBe(201);
  const result = await response.json() as { listing: { id: string } };
  return { id: result.listing.id, imagePath: image.path, stagedPath: image.stagedPath };
}

test("staging proves listing, search, RLS, messaging, reporting and moderation paths", async () => {
  test.skip(
    missingStagingVariables.length > 0,
    `BLOCKED: missing staging configuration: ${missingStagingVariables.join(", ")}`,
  );
  test.skip(
    process.env.STAGING_CONFIRM_NON_PRODUCTION !== "I_CONFIRM_STAGING_ONLY",
    "BLOCKED: set STAGING_CONFIRM_NON_PRODUCTION=I_CONFIRM_STAGING_ONLY only for a dedicated non-production project.",
  );

  const stagingUrl = new URL(process.env.STAGING_SUPABASE_URL!);
  if (stagingUrl.hostname !== `${process.env.STAGING_PROJECT_REF}.supabase.co`) {
    throw new Error("STAGING_PROJECT_REF does not match STAGING_SUPABASE_URL.");
  }
  const baseUrl = new URL(process.env.STAGING_BASE_URL!);
  if (baseUrl.protocol !== "https:" || !baseUrl.hostname.endsWith(".vercel.app")) {
    throw new Error("STAGING_BASE_URL must be an HTTPS Vercel preview URL, not a production custom domain.");
  }

  const service = createClient(
    process.env.STAGING_SUPABASE_URL!,
    process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
  const users: StagingUser[] = [];
  const listings: { id: string; imagePath: string; stagedPath: string }[] = [];
  let conversationId: string | undefined;
  let buyerAccountBaseline: { id: string; status: string; sellerStatus: string | null } | undefined;
  let buyerBanAttempted = false;
  const cleanupImages: string[] = [];

  try {
    const buyer = await signIn({
      email: process.env.STAGING_USER_A_EMAIL!,
      password: process.env.STAGING_USER_A_PASSWORD!,
    });
    users.push(buyer);
    const seller = await signIn({
      email: process.env.STAGING_USER_B_EMAIL!,
      password: process.env.STAGING_USER_B_PASSWORD!,
    });
    users.push(seller);
    const unverified = await signIn({
      email: process.env.STAGING_UNVERIFIED_EMAIL!,
      password: process.env.STAGING_UNVERIFIED_PASSWORD!,
    });
    users.push(unverified);
    const admin = await signIn({
      email: process.env.STAGING_ADMIN_EMAIL!,
      password: process.env.STAGING_ADMIN_PASSWORD!,
    });
    users.push(admin);
    expect(buyer.user.phone_confirmed_at).toBeTruthy();
    expect(seller.user.phone_confirmed_at).toBeTruthy();
    expect(unverified.user.phone_confirmed_at).toBeFalsy();
    expect(buyer.user.email).toBeTruthy();
    expect(buyer.user.phone).toBeTruthy();
    const captchaRequired = await buyer.context.post("/api/auth/otp/send", {
      data: { phone: buyer.user.phone, display_name: "Staging Buyer" },
    });
    expect(captchaRequired.status()).toBe(503);
    const clientRedirectRejected = await buyer.context.post("/api/auth/email/send", {
      data: { email: buyer.user.email, redirect_to: "https://attacker.example/auth/callback" },
    });
    expect(clientRedirectRejected.status()).toBe(400);
    const { data: buyerProfile, error: buyerProfileError } = await service.from("profiles")
      .select("account_status").eq("id", buyer.user.id).single();
    const { data: buyerSellerProfile, error: buyerSellerError } = await service.from("seller_profiles")
      .select("status").eq("user_id", buyer.user.id).maybeSingle();
    expect(buyerProfileError).toBeNull();
    expect(buyerSellerError).toBeNull();
    expect(buyerProfile.account_status).toBe("active");
    expect(buyerSellerProfile?.status).toBe("pending");
    buyerAccountBaseline = {
      id: buyer.user.id,
      status: buyerProfile.account_status,
      sellerStatus: buyerSellerProfile?.status ?? null,
    };

    expect((await buyer.context.post("/api/uploads/sign", {
      data: { content_type: "text/plain", size: 20 },
    })).status()).toBe(400);
    expect((await buyer.context.post("/api/uploads/sign", {
      data: { content_type: "image/png", size: 5 * 1024 * 1024 + 1 },
    })).status()).toBe(400);
    expect((await unverified.context.post("/api/uploads/sign", {
      data: { content_type: "image/png", size: 20 },
    })).status()).toBe(403);
    expect((await buyer.context.post("/api/uploads/finalize", {
      data: { path: `${seller.user.id}/${randomUUID()}` },
    })).status()).toBe(404);
    const oversizedBody = await buyer.context.post("/api/listings", {
      data: { payload: "x".repeat(70 * 1024) },
    });
    expect(oversizedBody.status()).toBe(413);

    const unverifiedResponse = await unverified.context.post("/api/listings", {
      data: {
        brand: "Motorola",
        model: "Edge 2022",
        category: "Phones",
        subcategory: "Smartphone",
        condition: "Good",
        price_pkr: 25000,
        city: "Karachi",
        area: "Staging test area",
        pta_status: "Unknown",
        images: [`${unverified.user.id}/${randomUUID()}.webp`],
      },
    });
    expect(unverifiedResponse.status()).toBe(403);

    const ownListing = await createListing(buyer.context, "Edge 2022", { r: 210, g: 40, b: 40 }, cleanupImages);
    listings.push(ownListing);
    const samsungListing = await createListing(buyer.context, "Galaxy S8", { r: 40, g: 210, b: 40 }, cleanupImages);
    listings.push(samsungListing);
    const infinixListing = await createListing(buyer.context, "Hot 30", { r: 40, g: 40, b: 210 }, cleanupImages);
    listings.push(infinixListing);
    const sellerListing = await createListing(seller.context, "Galaxy S9", { r: 210, g: 210, b: 40 }, cleanupImages);
    listings.push(sellerListing);

    const storedImage = await service.storage.from("listing-images").download(ownListing.imagePath);
    expect(storedImage.error).toBeNull();
    if (storedImage.error || !storedImage.data) throw new Error("Could not read the processed staging image.");
    const processedMetadata = await sharp(Buffer.from(await storedImage.data.arrayBuffer())).metadata();
    expect(processedMetadata.format).toBe("webp");
    expect(processedMetadata.exif).toBeUndefined();

    const ownRead = await buyer.context.get(`/api/listings/${ownListing.id}`);
    expect(ownRead.status()).toBe(200);
    const otherOwnerRead = await seller.context.get(`/api/listings/${ownListing.id}`);
    expect(otherOwnerRead.status()).toBe(404);

    const nonAdminAction = await seller.context.post("/api/admin/actions", {
      data: { action: "approve_listing", target_id: ownListing.id, reason: "Staging access-control positive control." },
    });
    expect(nonAdminAction.status()).toBe(403);

    for (const listing of listings) {
      const approval = await admin.context.post("/api/admin/actions", {
        data: { action: "approve_listing", target_id: listing.id, reason: "Staging-only acceptance run." },
      });
      expect(approval.status()).toBe(200);
    }

    const { data: actionRows, error: actionError } = await service.from("moderation_actions")
      .select("id,target_id,action,reason")
      .in("target_id", listings.map(({ id }) => id))
      .eq("action", "approve_listing");
    expect(actionError).toBeNull();
    expect(actionRows).toHaveLength(listings.length);

    const motorolaResponse = await buyer.context.get("/api/search?q=Motorola%20Edge%202022");
    expect(motorolaResponse.status()).toBe(200);
    const motorola = await motorolaResponse.json() as { listings: { id: string; brand: string }[] };
    expect(motorola.listings.map(({ id }) => id)).toEqual([ownListing.id]);
    expect(motorola.listings.every(({ brand }) => brand === "Motorola")).toBe(true);

    const samsungResponse = await buyer.context.get("/api/search?q=Samsung%20Galaxy%20S8");
    expect(samsungResponse.status()).toBe(200);
    const samsung = await samsungResponse.json() as { listings: { id: string; brand: string }[] };
    expect(samsung.listings.map(({ id }) => id)).toEqual([samsungListing.id]);

    const infinixResponse = await buyer.context.get("/api/search?brand=Infinix&q=Hot%2030");
    expect(infinixResponse.status()).toBe(200);
    const infinix = await infinixResponse.json() as { listings: { id: string; brand: string }[] };
    expect(infinix.listings.map(({ id }) => id)).toEqual([infinixListing.id]);
    expect((await buyer.context.get(`/api/search?q=${"x".repeat(10_000)}`)).status()).toBe(400);
    expect((await buyer.context.get("/api/search?q=%00")).status()).toBe(400);
    expect((await buyer.context.get("/api/search?q=Motorola&unknown=1")).status()).toBe(400);
    const oversizedSqlSearch = await service.rpc("search_active_listings", {
      p_search_text: "x".repeat(10_000),
    });
    expect(oversizedSqlSearch.error).toBeNull();
    expect((oversizedSqlSearch.data as { total_count: number }).total_count).toBe(0);

    const publicPayload = JSON.stringify(motorola);
    expect(publicPayload).not.toContain(buyer.user.email ?? "");
    expect(publicPayload).not.toContain(buyer.user.phone ?? "not-a-phone");
    expect(publicPayload).not.toContain("imei");

    const report = await buyer.context.post("/api/reports", {
      data: { listing_id: sellerListing.id, reason: "incorrect_information", details: "Staging-only report check." },
    });
    expect(report.status()).toBe(201);
    const reportId = (await report.json() as { id: string }).id;
    const resolveReport = await admin.context.post("/api/admin/actions", {
      data: { action: "resolve_report", target_id: reportId, reason: "Staging-only report moderation positive control." },
    });
    expect(resolveReport.status()).toBe(200);
    const { data: reviewedReport, error: reviewedReportError } = await service.from("reports")
      .select("status").eq("id", reportId).single();
    expect(reviewedReportError).toBeNull();
    expect(reviewedReport.status).toBe("reviewed");
    const { data: reportAudit, error: reportAuditError } = await service.from("moderation_actions")
      .select("id").eq("target_type", "report").eq("target_id", reportId).eq("action", "resolve_report");
    expect(reportAuditError).toBeNull();
    expect(reportAudit).toHaveLength(1);

    const conversation = await buyer.context.post("/api/conversations", {
      data: { listing_id: sellerListing.id },
    });
    expect(conversation.status()).toBe(201);
    conversationId = (await conversation.json() as { conversation_id: string }).conversation_id;
    const sentMessage = await buyer.context.post(`/api/conversations/${conversationId}/messages`, {
      data: { body: "Staging-only participant read/write positive control." },
    });
    expect(sentMessage.status()).toBe(201);
    const participantRead = await seller.context.get(`/api/conversations/${conversationId}/messages`);
    expect(participantRead.status()).toBe(200);
    expect(JSON.stringify(await participantRead.json())).toContain("Staging-only participant read/write positive control.");
    const thirdPartyRead = await unverified.context.get(`/api/conversations/${conversationId}/messages`);
    expect(thirdPartyRead.status()).toBe(404);
    const thirdPartyWrite = await unverified.context.post(`/api/conversations/${conversationId}/messages`, {
      data: { body: "Unauthorized staging write attempt." },
    });
    expect(thirdPartyWrite.status()).toBe(404);

    for (let index = 1; index < 12; index += 1) {
      const allowedMessage = await buyer.context.post(`/api/conversations/${conversationId}/messages`, {
        data: { body: `Staging message rate positive control ${index}.` },
      });
      expect(allowedMessage.status()).toBe(201);
    }
    const blockedMessage = await buyer.context.post(`/api/conversations/${conversationId}/messages`, {
      data: { body: "This thirteenth message must be rate limited." },
    });
    expect(blockedMessage.status()).toBe(429);

    const limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.fixedWindow(2, "60 s"),
      prefix: "techdrop:rate-limit",
    });
    for (const identifier of [`staging-ip:${randomUUID()}`, `staging-user:${randomUUID()}`]) {
      const key = createHash("sha256").update(identifier).digest("hex");
      expect((await limiter.limit(key)).success).toBe(true);
      expect((await limiter.limit(key)).success).toBe(true);
      expect((await limiter.limit(key)).success).toBe(false);
    }

    buyerBanAttempted = true;
    const ban = await admin.context.post("/api/admin/actions", {
      data: { action: "ban_user", target_id: buyer.user.id, reason: "Staging-only temporary ban positive control." },
    });
    expect(ban.status()).toBe(200);
    const blockedListing = await buyer.context.post("/api/listings", {
      data: {
        brand: "Motorola",
        model: "Blocked While Banned",
        category: "Phones",
        subcategory: "Smartphone",
        condition: "Good",
        price_pkr: 25000,
        city: "Karachi",
        area: "Staging test area",
        pta_status: "Unknown",
        images: [ownListing.imagePath],
      },
    });
    expect(blockedListing.status()).toBe(403);
    const unban = await admin.context.post("/api/admin/actions", {
      data: { action: "unban_user", target_id: buyer.user.id, reason: "Staging-only restore after ban positive control." },
    });
    expect(unban.status()).toBe(200);
    const { data: restoredProfile, error: restoredProfileError } = await service.from("profiles")
      .select("account_status").eq("id", buyer.user.id).single();
    expect(restoredProfileError).toBeNull();
    expect(restoredProfile.account_status).toBe(buyerAccountBaseline.status);
    const { data: banAudit, error: banAuditError } = await service.from("moderation_actions")
      .select("action").eq("target_type", "user").eq("target_id", buyer.user.id);
    expect(banAuditError).toBeNull();
    expect(banAudit.map(({ action }) => action)).toEqual(expect.arrayContaining(["ban_user", "unban_user"]));
  } finally {
    const cleanupFailures: string[] = [];
    const checkCleanup = async (
      label: string,
      operation: PromiseLike<{ error: { message: string } | null }>,
    ) => {
      try {
        const { error } = await operation;
        if (error) cleanupFailures.push(`${label}: ${error.message}`);
      } catch (error) {
        cleanupFailures.push(`${label}: ${error instanceof Error ? error.message : "unknown failure"}`);
      }
    };
    if (conversationId) {
      await checkCleanup("messages", service.from("messages").delete().eq("conversation_id", conversationId));
      await checkCleanup("conversation", service.from("conversations").delete().eq("id", conversationId));
    }
    if (listings.length) {
      const listingIds = listings.map(({ id }) => id);
      await checkCleanup("reports", service.from("reports").delete().in("listing_id", listingIds));
      await checkCleanup("listing events", service.from("listing_events").delete().in("listing_id", listingIds));
      await checkCleanup("listings", service.from("listings").delete().in("id", listingIds));
    }
    const finalPaths = cleanupImages.filter((path) => path.endsWith(".webp"));
    const stagedPaths = cleanupImages.filter((path) => !path.endsWith(".webp"));
    if (finalPaths.length) {
      await checkCleanup("processed images", service.storage.from("listing-images").remove(finalPaths));
      await checkCleanup("image fingerprints", service.from("listing_image_fingerprints").delete().in("storage_path", finalPaths));
    }
    if (stagedPaths.length) await checkCleanup("quarantined images", service.storage.from("listing-uploads").remove(stagedPaths));
    if (buyerAccountBaseline && buyerBanAttempted) {
      await checkCleanup("buyer account status", service.from("profiles")
        .update({ account_status: buyerAccountBaseline.status }).eq("id", buyerAccountBaseline.id));
      if (buyerAccountBaseline.sellerStatus) {
        await checkCleanup("buyer seller status", service.from("seller_profiles")
          .update({ status: buyerAccountBaseline.sellerStatus }).eq("user_id", buyerAccountBaseline.id));
      }
    }
    for (const user of users) await user.context.dispose();
    if (cleanupFailures.length) throw new Error(`Staging fixture cleanup failed: ${cleanupFailures.join("; ")}`);
  }
});
