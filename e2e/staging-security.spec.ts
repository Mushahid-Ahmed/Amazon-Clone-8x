import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { expect, request as playwrightRequest, test, type APIRequestContext } from "@playwright/test";
import sharp from "sharp";
import { parseSearchQuery, type SearchAliases } from "../lib/search-parser";

// The listing review rejects runs of ten or more digits as contact details, and
// a raw UUID occasionally contains such a run in its last group. Map digits to
// letters so fixture notes stay unique without tripping the guard.
function fixtureId(): string {
  return randomUUID().replace(/\d/g, (digit) => "ghijklmnop"[Number(digit)]);
}

type Credentials = { email: string; password: string };
type StagingUser = { context: APIRequestContext; user: User };
type AuthClientConfig = { url: string; anonKey: string; baseURL: string };

const isLocalTarget = process.env.TEST_TARGET === "local";
const localSupabaseUrl = "http://127.0.0.1:54321";
const localAppUrl = "http://127.0.0.1:3000";

function validateLocalDatabaseUrl(databaseUrl: string | undefined): string {
  if (!databaseUrl) throw new Error("Local test mode requires TEST_DATABASE_URL.");
  const parsed = new URL(databaseUrl);
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)
    || parsed.hostname !== "127.0.0.1"
    || parsed.port !== "54322"
    || parsed.pathname !== "/postgres"
    || parsed.search
    || parsed.hash) {
    throw new Error("Local SQL test operations only permit the local Supabase postgres database.");
  }
  return databaseUrl;
}

function runLocalSql(databaseUrl: string, sql: string): string {
  if (!isLocalTarget) throw new Error("Direct SQL is restricted to the local E2E target.");
  return execFileSync("psql", [databaseUrl, "-At", "-v", "ON_ERROR_STOP=1", "-c", sql], {
    encoding: "utf8",
    stdio: "pipe",
  }).trim();
}

function sqlLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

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

async function signIn(credentials: Credentials, config: AuthClientConfig): Promise<StagingUser> {
  const cookieJar = new Map<string, {
    value: string;
    options: { httpOnly?: boolean; secure?: boolean; sameSite?: boolean | "lax" | "strict" | "none" };
  }>();
  const supabase = createServerClient(config.url, config.anonKey, {
    cookieOptions: { httpOnly: true, secure: !isLocalTarget, sameSite: "lax", path: "/" },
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
    expect(cookie.options.secure).toBe(!isLocalTarget);
    expect(String(cookie.options.sameSite).toLowerCase()).toBe("lax");
  }
  const cookieHeader = [...cookieJar.entries()].map(([name, cookie]) => `${name}=${cookie.value}`).join("; ");
  const context = await playwrightRequest.newContext({
    baseURL: config.baseURL,
    extraHTTPHeaders: {
      Cookie: cookieHeader,
      ...(isLocalTarget
        ? { "x-forwarded-for": `192.0.2.${(Number.parseInt(data.user.id.slice(0, 8), 16) % 254) + 1}` }
        : {}),
    },
  });
  return { context, user: data.user };
}

// A flat-colour image hashes the same no matter its colour, so every fixture would
// look like a reused photo. Deterministic noise keyed to the colour keeps distinct
// colours perceptually distinct while identical colours stay identical duplicates.
function fixturePixels(color: { r: number; g: number; b: number }): Buffer {
  const width = 48;
  const height = 48;
  const pixels = Buffer.alloc(width * height * 3);
  let state = ((color.r << 16) | (color.g << 8) | color.b) ^ 0x9e3779b9;
  const clamp = (value: number) => Math.max(0, Math.min(255, value));
  for (let offset = 0; offset < pixels.length; offset += 3) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    const jitter = (state % 101) - 50;
    pixels[offset] = clamp(color.r + jitter);
    pixels[offset + 1] = clamp(color.g + jitter);
    pixels[offset + 2] = clamp(color.b + jitter);
  }
  return pixels;
}

async function uploadImage(
  context: APIRequestContext,
  color: { r: number; g: number; b: number },
  cleanupImages: string[],
  finalize = true,
) {
  const image = await sharp(fixturePixels(color), { raw: { width: 48, height: 48, channels: 3 } })
    .jpeg().withExif({
      IFD0: { Make: "TechDrop staging fixture" },
      IFD2: { GPSLatitude: "24/1,51/1,0/1", GPSLatitudeRef: "N" },
    }).toBuffer();
  const signResponse = await context.post("/api/uploads/sign", {
    data: { content_type: "image/jpeg", size: image.byteLength },
  });
  expect(signResponse.status()).toBe(200);
  const signed = await signResponse.json() as { path: string; upload_url: string };
  const uploadOrigin = new URL(signed.upload_url).origin;
  const allowedUploadOrigin = isLocalTarget
    ? localSupabaseUrl
    : new URL(process.env.STAGING_SUPABASE_URL!).origin;
  if (uploadOrigin !== allowedUploadOrigin) throw new Error("Signed upload URL escaped the configured test Supabase project.");
  cleanupImages.push(signed.path);
  const uploadResponse = await fetch(signed.upload_url, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
    body: image,
  });
  expect(uploadResponse.ok).toBe(true);
  if (!finalize) {
    cleanupImages.push(signed.path);
    return { path: signed.path, stagedPath: signed.path };
  }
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
      seller_notes: `Staging-only temporary fixture ${fixtureId()}`,
      images: [image.path],
    },
  });
  expect(response.status()).toBe(201);
  const result = await response.json() as { listing: { id: string; status: string } };
  return { id: result.listing.id, status: result.listing.status, imagePath: image.path, stagedPath: image.stagedPath };
}

test("staging proves listing, search, RLS, messaging, reporting and moderation paths", async () => {
  if (!isLocalTarget) {
    test.skip(
      missingStagingVariables.length > 0,
      `BLOCKED: missing staging configuration: ${missingStagingVariables.join(", ")}`,
    );
    test.skip(
      process.env.STAGING_CONFIRM_NON_PRODUCTION !== "I_CONFIRM_STAGING_ONLY",
      "BLOCKED: set STAGING_CONFIRM_NON_PRODUCTION=I_CONFIRM_STAGING_ONLY only for a dedicated non-production project.",
    );
  } else {
    if (process.env.STAGING_CONFIRM_NON_PRODUCTION !== "I_CONFIRM_STAGING_ONLY") {
      throw new Error("Local test mode requires explicit non-production confirmation.");
    }
    if (process.env.LOCAL_SUPABASE_URL !== localSupabaseUrl
      || process.env.NEXT_PUBLIC_SUPABASE_URL !== localSupabaseUrl
      || process.env.NEXT_PUBLIC_SITE_URL !== localAppUrl
      || process.env.STAGING_BASE_URL
      || process.env.BASE_URL) {
      throw new Error("Local mode only permits the exact 127.0.0.1 app and Supabase URLs.");
    }
  }

  const supabaseUrl = isLocalTarget ? localSupabaseUrl : process.env.STAGING_SUPABASE_URL!;
  const anonKey = isLocalTarget
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    : process.env.STAGING_SUPABASE_ANON_KEY!;
  const serviceKey = isLocalTarget
    ? process.env.SUPABASE_SERVICE_ROLE_KEY!
    : process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY!;
  const baseURL = isLocalTarget ? localAppUrl : process.env.STAGING_BASE_URL!;
  const testDatabaseUrl = isLocalTarget
    ? validateLocalDatabaseUrl(process.env.TEST_DATABASE_URL)
    : undefined;
  if (isLocalTarget && (!anonKey || !serviceKey || !process.env.TEST_DATABASE_URL || !process.env.CRON_SECRET)) {
    throw new Error("Local mode requires local Supabase keys, TEST_DATABASE_URL and CRON_SECRET.");
  }
  const stagingUrl = new URL(supabaseUrl);
  if (!isLocalTarget && stagingUrl.hostname !== `${process.env.STAGING_PROJECT_REF}.supabase.co`) {
    throw new Error("STAGING_PROJECT_REF does not match STAGING_SUPABASE_URL.");
  }
  const baseUrl = new URL(baseURL);
  if (isLocalTarget) {
    if (baseUrl.href !== `${localAppUrl}/`) throw new Error("Local app URL must be exactly http://127.0.0.1:3000.");
  } else if (baseUrl.protocol !== "https:" || !baseUrl.hostname.endsWith(".vercel.app")) {
    throw new Error("STAGING_BASE_URL must be an HTTPS Vercel preview URL, not a production custom domain.");
  }

  const service = createClient(
    supabaseUrl,
    serviceKey,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
  const authConfig: AuthClientConfig = { url: supabaseUrl, anonKey, baseURL };
  const users: StagingUser[] = [];
  const localUserIds: string[] = [];
  const listings: { id: string; status: string; imagePath: string; stagedPath: string }[] = [];
  let conversationId: string | undefined;
  let buyerAccountBaseline: { id: string; status: string; sellerStatus: string | null } | undefined;
  let buyerBanAttempted = false;
  const cleanupImages: string[] = [];
  const createLocalUser = async (
    role: string,
    emailVerified: boolean,
    grantAdmin = false,
  ): Promise<StagingUser> => {
    const email = `e2e-${role}-${randomUUID()}@example.test`;
    const password = `${randomUUID()}Aa1!`;
    const { data, error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `E2E ${role}` },
    });
    if (error || !data.user) throw new Error(`Could not create local E2E ${role} account.`);
    localUserIds.push(data.user.id);

    const { error: profileError } = await service.from("profiles")
      .update({ display_name: `E2E ${role}` })
      .eq("id", data.user.id);
    if (profileError) throw new Error(`Could not initialize the local E2E ${role} profile.`);
    if (grantAdmin) {
      const { error: adminError } = await service.from("admin_users").insert({ user_id: data.user.id });
      if (adminError) throw new Error("Could not grant the local E2E administrator fixture.");
    }
    const signedIn = await signIn({ email, password }, authConfig);
    if (!emailVerified) {
      if (!testDatabaseUrl) throw new Error("Unverified local fixtures require the local database.");
      runLocalSql(testDatabaseUrl,
        `update auth.users set email_confirmed_at = null where id = ${sqlLiteral(data.user.id)};`);
    }
    return signedIn;
  };

  try {
    const buyer = isLocalTarget
      ? await createLocalUser("buyer", true)
      : await signIn({
        email: process.env.STAGING_USER_A_EMAIL!,
        password: process.env.STAGING_USER_A_PASSWORD!,
      }, authConfig);
    users.push(buyer);
    const seller = isLocalTarget
      ? await createLocalUser("seller", true)
      : await signIn({
        email: process.env.STAGING_USER_B_EMAIL!,
        password: process.env.STAGING_USER_B_PASSWORD!,
      }, authConfig);
    users.push(seller);
    const unverified = isLocalTarget
      ? await createLocalUser("unverified", false)
      : await signIn({
        email: process.env.STAGING_UNVERIFIED_EMAIL!,
        password: process.env.STAGING_UNVERIFIED_PASSWORD!,
      }, authConfig);
    users.push(unverified);
    const admin = isLocalTarget
      ? await createLocalUser("admin", true, true)
      : await signIn({
        email: process.env.STAGING_ADMIN_EMAIL!,
        password: process.env.STAGING_ADMIN_PASSWORD!,
      }, authConfig);
    users.push(admin);
    expect(buyer.user.email_confirmed_at).toBeTruthy();
    expect(seller.user.email_confirmed_at).toBeTruthy();
    expect(buyer.user.email).toBeTruthy();
    if (isLocalTarget && testDatabaseUrl) {
      const { data: unverifiedUser, error: unverifiedUserError } = await service.auth.admin
        .getUserById(unverified.user.id);
      expect(unverifiedUserError).toBeNull();
      expect(unverifiedUser.user?.email_confirmed_at).toBeFalsy();
    }
    const clientRedirectRejected = await buyer.context.post("/api/auth/email/send", {
      data: { email: buyer.user.email, redirect_to: "https://attacker.example/auth/callback" },
    });
    expect(clientRedirectRejected.status()).toBe(400);
    const invalidCode = await buyer.context.post("/api/auth/email/verify", {
      data: { email: buyer.user.email, token: "000000" },
    });
    expect(invalidCode.status()).toBe(400);
    expect((await invalidCode.json() as { error?: { code?: string } }).error?.code)
      .toBe("INVALID_CODE");
    const { data: buyerProfile, error: buyerProfileError } = await service.from("profiles")
      .select("account_status").eq("id", buyer.user.id).single();
    const { data: buyerSellerProfile, error: buyerSellerError } = await service.from("seller_profiles")
      .select("status").eq("user_id", buyer.user.id).maybeSingle();
    if (buyerProfileError || !buyerProfile) throw new Error("Could not load the local buyer profile.");
    if (buyerSellerError) throw new Error("Could not load the local buyer seller profile.");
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
    expect((await unverifiedResponse.json() as { error?: { code?: string } }).error?.code)
      .toBe("EMAIL_NOT_VERIFIED");

    const ownListing = await createListing(buyer.context, "Edge 2022", { r: 210, g: 40, b: 40 }, cleanupImages);
    expect(ownListing.status).toBe("active");
    listings.push(ownListing);
    const samsungListing = await createListing(seller.context, "Galaxy S8", { r: 40, g: 210, b: 40 }, cleanupImages);
    expect(samsungListing.status).toBe("active");
    listings.push(samsungListing);
    const infinixListing = await createListing(buyer.context, "Hot 30", { r: 40, g: 40, b: 210 }, cleanupImages);
    expect(infinixListing.status).toBe("active");
    listings.push(infinixListing);
    const draftListing = await createListing(seller.context, "Galaxy S9", { r: 210, g: 210, b: 40 }, cleanupImages);
    expect(draftListing.status).toBe("active");
    listings.push(draftListing);
    const heldListing = await createListing(seller.context, "C3 Probe", { r: 210, g: 40, b: 40 }, cleanupImages);
    expect(heldListing.status).toBe("pending_review");
    listings.push(heldListing);
    const { data: heldRow, error: heldError } = await service.from("listings")
      .select("requires_manual_review").eq("id", heldListing.id).single();
    expect(heldError).toBeNull();
    expect(heldRow?.requires_manual_review).toBe(true);
    const { error: draftError } = await service.from("listings")
      .update({ status: "draft" }).eq("id", draftListing.id);
    expect(draftError).toBeNull();

    const stolenImageListing = await seller.context.post("/api/listings", {
      data: {
        brand: "Samsung",
        model: "Galaxy S8",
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
    expect(stolenImageListing.status()).toBe(400);

    const health = await buyer.context.get("/api/health");
    const healthData = await health.json() as {
      status: string; database: string; rateLimit: string; storage: string;
    };
    expect(health.status()).toBe(200);
    expect(healthData).toEqual({
      status: "ok",
      database: "up",
      rateLimit: "memory",
      storage: "up",
    });

    if (isLocalTarget && testDatabaseUrl) {
      const oldOrphan = await uploadImage(buyer.context, { r: 35, g: 90, b: 145 }, cleanupImages);
      const oldQuarantine = await uploadImage(
        seller.context,
        { r: 90, g: 145, b: 35 },
        cleanupImages,
        false,
      );
      const recentQuarantine = await uploadImage(
        seller.context,
        { r: 35, g: 145, b: 90 },
        cleanupImages,
        false,
      );
      const recentOrphan = await uploadImage(seller.context, { r: 145, g: 90, b: 35 }, cleanupImages);
      runLocalSql(testDatabaseUrl, `
        update storage.objects
        set created_at = now() - interval '2 hours'
        where bucket_id = 'listing-uploads' and name = ${sqlLiteral(oldQuarantine.stagedPath)};
        update public.listing_image_fingerprints
        set created_at = now() - interval '48 hours'
        where storage_path = ${sqlLiteral(oldOrphan.path)} and listing_id is null;
      `);
      const unauthorizedReap = await buyer.context.get("/api/cron/reap-uploads");
      expect(unauthorizedReap.status()).toBe(401);
      const reap = await buyer.context.get("/api/cron/reap-uploads", {
        headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
      });
      expect(reap.status()).toBe(200);
      const reapData = await reap.json() as {
        quarantineDeleted: number; processedDeleted: number; fingerprintRowsDeleted: number;
      };
      expect(reapData.quarantineDeleted).toBeGreaterThanOrEqual(1);
      expect(reapData.processedDeleted).toBeGreaterThanOrEqual(1);
      expect(reapData.fingerprintRowsDeleted).toBeGreaterThanOrEqual(1);
      expect((await service.storage.from("listing-uploads").download(oldQuarantine.stagedPath)).error).toBeTruthy();
      expect((await service.storage.from("listing-images").download(oldOrphan.path)).error).toBeTruthy();
      expect((await service.storage.from("listing-uploads").download(recentQuarantine.stagedPath)).error).toBeNull();
      expect((await service.storage.from("listing-images").download(recentOrphan.path)).error).toBeNull();
      const { data: retainedFingerprint, error: retainedFingerprintError } = await service
        .from("listing_image_fingerprints").select("id").eq("storage_path", recentOrphan.path).single();
      expect(retainedFingerprintError).toBeNull();
      expect(retainedFingerprint).toBeTruthy();
    }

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
      data: { action: "approve_listing", target_id: heldListing.id, reason: "Staging access-control positive control." },
    });
    expect(nonAdminAction.status()).toBe(403);

    const approval = await admin.context.post("/api/admin/actions", {
      data: { action: "approve_listing", target_id: heldListing.id, reason: "Staging-only acceptance run." },
    });
    expect(approval.status()).toBe(200);

    const { data: actionRows, error: actionError } = await service.from("moderation_actions")
      .select("id,target_id,action,reason")
      .eq("target_id", heldListing.id)
      .eq("action", "approve_listing");
    expect(actionError).toBeNull();
    expect(actionRows).toHaveLength(1);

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
    const { data: aliasData, error: aliasError } = await service.rpc("get_search_aliases");
    expect(aliasError).toBeNull();
    const aliases = aliasData as SearchAliases;
    for (const [input, expectedBrand, expectedModel] of [
      ["iphone13 128", "Apple", "iPhone 13"],
      ["s23 ultra", "Samsung", "Galaxy S23 Ultra"],
      ["redmi note 12", "Redmi", "Redmi Note 12"],
      ["hot 30", "Infinix", "Infinix Hot 30"],
      ["pixel 8 pro", "Google", "Pixel 8 Pro"],
      ["m15 5g", "Samsung", "Galaxy M15 5G"],
    ]) {
      const parsed = parseSearchQuery(input, aliases);
      expect(parsed.filters.brand).toBe(expectedBrand);
      expect(parsed.filters.model).toBe(expectedModel);
    }
    expect(parseSearchQuery("iphone13 128", aliases).filters.variantTerms).toEqual(["128"]);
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
    expect(publicPayload).not.toMatch(/@example\.test/);
    expect(publicPayload).not.toContain("imei");

    const report = await buyer.context.post("/api/reports", {
      data: { listing_id: samsungListing.id, reason: "incorrect_information", details: "Staging-only report check." },
    });
    expect(report.status()).toBe(201);
    const reportId = (await report.json() as { id: string }).id;
    const resolveReport = await admin.context.post("/api/admin/actions", {
      data: { action: "resolve_report", target_id: reportId, reason: "Staging-only report moderation positive control." },
    });
    expect(resolveReport.status()).toBe(200);
    const { data: reviewedReport, error: reviewedReportError } = await service.from("reports")
      .select("status").eq("id", reportId).single();
    if (reviewedReportError || !reviewedReport) throw new Error("Could not load the moderated report.");
    expect(reviewedReport.status).toBe("reviewed");
    const { data: reportAudit, error: reportAuditError } = await service.from("moderation_actions")
      .select("id").eq("target_type", "report").eq("target_id", reportId).eq("action", "resolve_report");
    expect(reportAuditError).toBeNull();
    expect(reportAudit).toHaveLength(1);

    const conversation = await buyer.context.post("/api/conversations", {
      data: { listing_id: samsungListing.id },
    });
    expect(conversation.status()).toBe(201);
    conversationId = (await conversation.json() as { conversation_id: string }).conversation_id;
    const unverifiedContact = await unverified.context.post("/api/conversations", {
      data: { listing_id: samsungListing.id },
    });
    expect(unverifiedContact.status()).toBe(403);
    expect((await unverifiedContact.json() as { error?: { code?: string } }).error?.code)
      .toBe("EMAIL_NOT_VERIFIED");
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

    if (!isLocalTarget) {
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
    if (restoredProfileError || !restoredProfile) throw new Error("Could not verify the restored buyer profile.");
    expect(restoredProfile.account_status).toBe(buyerAccountBaseline.status);
    const { data: banAudit, error: banAuditError } = await service.from("moderation_actions")
      .select("action").eq("target_type", "user").eq("target_id", buyer.user.id);
    if (banAuditError || !banAudit) throw new Error("Could not load buyer moderation audit actions.");
    expect(banAudit.map(({ action }) => action)).toEqual(expect.arrayContaining(["ban_user", "unban_user"]));

    if (isLocalTarget) {
      const { error: expiryUpdateError } = await service.from("listings")
        .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
        .eq("id", samsungListing.id);
      expect(expiryUpdateError).toBeNull();
      const { data: expiredCount, error: expiryError } = await service.rpc("expire_active_listings");
      expect(expiryError).toBeNull();
      expect(expiredCount).toBe(1);
      const { data: expiredListing, error: expiredListingError } = await service
        .from("listings").select("status").eq("id", samsungListing.id).single();
      if (expiredListingError || !expiredListing) throw new Error("Could not load the expired listing.");
      expect(expiredListing.status).toBe("expired");
      const expiredSearch = await buyer.context.get("/api/search?q=Samsung%20Galaxy%20S8");
      expect(expiredSearch.status()).toBe(200);
      const expiredResults = await expiredSearch.json() as { listings: { id: string }[] };
      expect(expiredResults.listings.some(({ id }) => id === samsungListing.id)).toBe(false);
    }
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
    if (isLocalTarget && testDatabaseUrl) {
      try {
        runLocalSql(testDatabaseUrl, "truncate table public.moderation_actions, public.query_events;");
      } catch {
        cleanupFailures.push("local audit and query-event cleanup failed");
      }
      const localUserArray = localUserIds.length
        ? `array[${localUserIds.map(sqlLiteral).join(", ")}]::uuid[]`
        : "array[]::uuid[]";
      try {
        runLocalSql(
          testDatabaseUrl,
          `delete from auth.users where id = any(${localUserArray});`,
        );
      } catch {
        cleanupFailures.push("local E2E auth user cleanup failed");
      }

      const fixtureIds = {
        profiles: await service.from("profiles").select("id", { count: "exact", head: true }).in("id", localUserIds),
        sellerProfiles: await service.from("seller_profiles")
          .select("user_id", { count: "exact", head: true }).in("user_id", localUserIds),
        listings: await service.from("listings").select("id", { count: "exact", head: true }).in("id", listings.map(({ id }) => id)),
        reports: await service.from("reports").select("id", { count: "exact", head: true }).in("reporter_id", localUserIds),
        listingEvents: await service.from("listing_events")
          .select("id", { count: "exact", head: true }).in("listing_id", listings.map(({ id }) => id)),
        fingerprints: await service.from("listing_image_fingerprints")
          .select("id", { count: "exact", head: true }).in("owner_id", localUserIds),
        moderation: await service.from("moderation_actions").select("id", { count: "exact", head: true }),
        queryEvents: await service.from("query_events").select("id", { count: "exact", head: true }),
      };
      for (const [table, result] of Object.entries(fixtureIds)) {
        if (result.error) cleanupFailures.push(`${table} fixture verification failed: ${result.error.message}`);
        else if ((result.count ?? 0) > 0) cleanupFailures.push(`${table} fixture rows remain after local test teardown`);
      }
      if (conversationId) {
        const [conversations, messages] = await Promise.all([
          service.from("conversations").select("id", { count: "exact", head: true }).eq("id", conversationId),
          service.from("messages").select("id", { count: "exact", head: true }).eq("conversation_id", conversationId),
        ]);
        if (conversations.error) cleanupFailures.push(`conversation fixture verification failed: ${conversations.error.message}`);
        else if ((conversations.count ?? 0) > 0) cleanupFailures.push("conversation fixture row remains after local test teardown");
        if (messages.error) cleanupFailures.push(`message fixture verification failed: ${messages.error.message}`);
        else if ((messages.count ?? 0) > 0) cleanupFailures.push("message fixture rows remain after local test teardown");
      }
      try {
        const remainingAuthUsers = runLocalSql(
          testDatabaseUrl,
          `select count(*) from auth.users where id = any(${localUserArray});`,
        );
        if (remainingAuthUsers !== "0") cleanupFailures.push("local E2E auth users remain after teardown");
      } catch {
        cleanupFailures.push("local E2E auth user verification failed");
      }
    }
    if (cleanupFailures.length) throw new Error(`Staging fixture cleanup failed: ${cleanupFailures.join("; ")}`);
  }
});
