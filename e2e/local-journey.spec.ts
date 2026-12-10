import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

// The listing review rejects runs of ten or more digits as contact details, and
// a raw UUID occasionally contains such a run in its last group. Map digits to
// letters so fixture notes stay unique without tripping the guard.
function fixtureId(): string {
  return randomUUID().replace(/\d/g, (digit) => "ghijklmnop"[Number(digit)]);
}
import sharp from "sharp";

const isLocalTarget = process.env.TEST_TARGET === "local";
const localSupabaseUrl = "http://127.0.0.1:54321";
const localAppUrl = "http://127.0.0.1:3000";
const localMailpitUrl = "http://127.0.0.1:54324";

test.skip(!isLocalTarget, "The browser journey requires the isolated local Supabase target.");

type Persona = {
  id: string;
  email: string;
  page: Page;
  errors: string[];
};

type StorageObject = {
  bucket: "listing-uploads" | "listing-images";
  path: string;
};

function validateLocalDatabaseUrl(databaseUrl: string | undefined): string {
  if (!databaseUrl) throw new Error("Local journey requires TEST_DATABASE_URL.");
  const parsed = new URL(databaseUrl);
  if (!["postgres:", "postgresql:"].includes(parsed.protocol)
    || parsed.hostname !== "127.0.0.1"
    || parsed.port !== "54322"
    || parsed.pathname !== "/postgres"
    || parsed.search
    || parsed.hash) {
    throw new Error("Local journey SQL operations only permit the local Supabase postgres database.");
  }
  return databaseUrl;
}

function runLocalSql(databaseUrl: string, sql: string): string {
  if (!isLocalTarget) throw new Error("Direct SQL is restricted to the local journey target.");
  return execFileSync("psql", [databaseUrl, "-X", "-q", "-A", "-t", "-F", "\t", "-v", "ON_ERROR_STOP=1", "-c", sql], {
    encoding: "utf8",
    stdio: "pipe",
  }).trim();
}

function sqlLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function sqlUuidArray(values: string[]): string {
  for (const value of values) {
    if (!/^[0-9a-f-]{36}$/i.test(value)) throw new Error("Journey cleanup received an invalid fixture UUID.");
  }
  return values.length ? `ARRAY[${values.map(sqlLiteral).join(",")}]::uuid[]` : "ARRAY[]::uuid[]";
}

function sqlTextArray(values: string[]): string {
  return values.length ? `ARRAY[${values.map(sqlLiteral).join(",")}]::text[]` : "ARRAY[]::text[]";
}

async function waitForEmailBody(email: string): Promise<string> {
  let messageId = "";
  await expect.poll(async () => {
    const messagesResponse = await fetch(new URL("/api/v1/messages", localMailpitUrl));
    if (!messagesResponse.ok) return "";
    const result = await messagesResponse.json() as { messages?: Array<Record<string, unknown>> };
    const message = result.messages?.find((item) => {
      const recipients = (item.To ?? item.to) as Array<Record<string, unknown>> | undefined;
      return recipients?.some((recipient) =>
        String(recipient.Address ?? recipient.address ?? "").toLowerCase() === email.toLowerCase());
    });
    messageId = String(message?.ID ?? message?.id ?? "");
    return messageId;
  }, { timeout: 15_000, message: "The local Supabase email should arrive in Mailpit." }).not.toBe("");

  const messageResponse = await fetch(new URL(`/api/v1/message/${encodeURIComponent(messageId)}`, localMailpitUrl));
  if (!messageResponse.ok) throw new Error("Could not open the local Supabase email message.");
  const message = await messageResponse.json() as Record<string, unknown>;
  return `${String(message.Text ?? message.text ?? "")}\n${String(message.HTML ?? message.html ?? "")}`
    .replace(/&amp;/g, "&");
}

async function waitForEmailActionLink(email: string): Promise<URL> {
  const emailBody = await waitForEmailBody(email);
  const actionLinkText = emailBody.match(/https?:\/\/127\.0\.0\.1:54321\/auth\/v1\/verify\?[^\s"'<>]+/)?.[0];
  if (!actionLinkText) throw new Error("The local Supabase email did not contain its verification link.");
  return new URL(actionLinkText);
}

async function waitForEmailCode(email: string): Promise<string> {
  const emailBody = await waitForEmailBody(email);
  const code = emailBody.match(/enter the code:\s*(\d{6})/i)?.[1];
  if (!code) throw new Error("The local Supabase email did not contain its 6-digit code.");
  return code;
}

// The duplicate-photo trigger hashes the rendered photo, so sharing one drawing
// between fixtures would look like a reused photo. Each layout differs enough
// in shape placement to keep clean fixtures 19+ bits apart (threshold is 5).
const FIXTURE_LAYOUTS = [
  (shape: string) => `<rect x="28" y="24" width="118" height="176" rx="18" fill="${shape}"/><circle cx="224" cy="82" r="44" fill="#ffffff"/><path d="M172 190 L236 126 L292 190 Z" fill="${shape}"/>`,
  (shape: string) => `<rect x="174" y="24" width="118" height="176" rx="18" fill="${shape}"/><circle cx="96" cy="82" r="44" fill="#ffffff"/><path d="M28 190 L84 126 L148 190 Z" fill="${shape}"/>`,
  (shape: string) => `<rect x="40" y="128" width="240" height="76" rx="14" fill="${shape}"/><circle cx="70" cy="60" r="36" fill="#ffffff"/><path d="M200 76 L244 30 L292 76 Z" fill="${shape}"/>`,
  (shape: string) => `<circle cx="150" cy="110" r="64" fill="#ffffff"/><rect x="258" y="40" width="24" height="160" rx="12" fill="${shape}"/><path d="M60 210 L110 150 L160 210 Z" fill="${shape}"/>`,
  (shape: string) => `<circle cx="250" cy="120" r="52" fill="#ffffff"/><rect x="20" y="30" width="56" height="180" rx="10" fill="${shape}"/><path d="M96 96 L156 36 L216 96 Z" fill="${shape}"/>`,
] as const;

async function createFixtureImage(directory: string, name: string, background: string, shape: string, layout: number): Promise<string> {
  const filePath = join(directory, `${name}.jpg`);
  const drawing = Buffer.from(
    `<svg width="320" height="240" xmlns="http://www.w3.org/2000/svg">${FIXTURE_LAYOUTS[layout](shape)}</svg>`,
  );
  await sharp({
    create: { width: 320, height: 240, channels: 3, background },
  }).composite([{ input: drawing }]).jpeg({ quality: 90 }).toFile(filePath);
  return filePath;
}

if (isLocalTarget) {
test("local browser journey publishes, discovers, messages, reports, moderates, edits, relists and withdraws a listing", async ({ browser }) => {
  const requiredVariables = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "TEST_DATABASE_URL",
    "CRON_SECRET",
  ] as const;
  const missingVariables = requiredVariables.filter((name) => !process.env[name]);
  if (missingVariables.length) {
    throw new Error(`Local journey prerequisites are missing: ${missingVariables.join(", ")}.`);
  }
  if (process.env.LOCAL_SUPABASE_URL !== localSupabaseUrl
    || process.env.NEXT_PUBLIC_SUPABASE_URL !== localSupabaseUrl
    || process.env.NEXT_PUBLIC_SITE_URL !== localAppUrl
    || process.env.STAGING_BASE_URL
    || process.env.BASE_URL) {
    throw new Error("Local journey only permits the exact 127.0.0.1 app and Supabase URLs.");
  }

  const databaseUrl = validateLocalDatabaseUrl(process.env.TEST_DATABASE_URL);
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const service = createClient(
    localSupabaseUrl,
    serviceRoleKey,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
  );
  const userIds: string[] = [];
  const personas: Persona[] = [];
  const contexts: BrowserContext[] = [];
  const storageObjects: StorageObject[] = [];
  const fixtureListingIds: string[] = [];
  const conversationIds: string[] = [];
  const reportIds: string[] = [];
  const cleanupFailures: string[] = [];
  const tempDirectory = await mkdtemp(join(tmpdir(), "techdrop-local-journey-"));
  const sellerNotes = `Phase 7 browser journey ${fixtureId()}`;
  const samsungNotes = `Phase 7 cross-brand fixture ${fixtureId()}`;
  const oneplusNotes = `Phase 7 expiry fixture ${fixtureId()}`;
  const reportDetails = `Phase 7 UI report ${randomUUID().replace(/[0-9-]/g, "")}`;
  const buyerMessage = "Is this Motorola device available for inspection?";
  const sellerReply = "Yes, you can inspect it in person.";
  let assertionCount = 0;
  const check = <T,>(actual: T, message?: string) => {
    assertionCount += 1;
    return expect(actual, message);
  };

  const createPersona = async (role: "seller" | "seller2" | "buyer" | "admin" | "outsider" | "unverified"): Promise<Persona> => {
    const email = `e2e-journey-${role}-${randomUUID()}@example.test`;
    const password = `${randomUUID()}Aa1!`;
    const { data, error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: `Journey ${role}` },
    });
    if (error || !data.user) throw new Error(`Could not create the local ${role} journey account.`);
    userIds.push(data.user.id);

    const { error: profileError } = await service.from("profiles")
      .update({ display_name: `Journey ${role}` })
      .eq("id", data.user.id);
    if (profileError) {
      throw new Error(`Could not prepare the local ${role} journey profile: ${profileError.message}`);
    }
    if (role === "admin") {
      const { error: adminError } = await service.from("admin_users").insert({ user_id: data.user.id });
      if (adminError) throw new Error("Could not grant the local journey administrator fixture.");
    }

    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(`console: ${message.text().slice(0, 300)}`);
    });
    const persona = { id: data.user.id, email, page, errors };
    personas.push(persona);
    const redirectTo = new URL("/auth/callback?next=/sell", localAppUrl).toString();
    const authCookies: Array<{ name: string; value: string }> = [];
    const localAuth = createServerClient(localSupabaseUrl, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookieOptions: { httpOnly: true, secure: false, sameSite: "lax", path: "/" },
      cookies: {
        getAll: () => authCookies,
        setAll: (cookiesToSet) => {
          authCookies.splice(0, authCookies.length, ...cookiesToSet.map(({ name, value }) => ({ name, value })));
        },
      },
    });

    if (role === "seller" || role === "buyer") {
      const { error: otpError } = await localAuth.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
      });
      if (otpError) throw new Error(`Could not start the local ${role} email sign-in.`);
      const actionLink = await waitForEmailActionLink(email);
      if (actionLink.origin !== localSupabaseUrl || actionLink.searchParams.get("redirect_to") !== redirectTo) {
        throw new Error("The local Supabase email link targeted an unexpected origin.");
      }
      await context.addCookies(authCookies.map(({ name, value }) => ({
        name,
        value,
        url: localAppUrl,
        httpOnly: true,
        secure: false,
        sameSite: "Lax" as const,
      })));
      await page.goto(actionLink.toString(), { waitUntil: "domcontentloaded" });
    } else if (role === "unverified") {
      const { error: passwordError } = await localAuth.auth.signInWithPassword({ email, password });
      if (passwordError) throw new Error(`Could not sign in the local ${role} journey account.`);
      await context.addCookies(authCookies.map(({ name, value }) => ({
        name,
        value,
        url: localAppUrl,
        httpOnly: true,
        secure: false,
        sameSite: "Lax" as const,
      })));
      runLocalSql(databaseUrl,
        `update auth.users set email_confirmed_at = null where id = ${sqlLiteral(data.user.id)};`);
      await page.goto("/search");
    } else {
      const { data: linkData, error: linkError } = await service.auth.admin.generateLink({
        type: "magiclink",
        email,
        options: { redirectTo },
      });
      if (linkError || !linkData.properties.email_otp) {
        throw new Error(`Could not generate the local ${role} one-time sign-in prerequisite.`);
      }
      const verificationClient = createClient(localSupabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { data: verification, error: verificationError } = await verificationClient.auth.verifyOtp({
        email,
        token: linkData.properties.email_otp,
        type: "magiclink",
      });
      if (verificationError || !verification.session || verification.user.id !== data.user.id) {
        throw new Error(`Could not verify the local ${role} one-time sign-in prerequisite.`);
      }
      const { error: sessionError } = await localAuth.auth.setSession({
        access_token: verification.session.access_token,
        refresh_token: verification.session.refresh_token,
      });
      if (sessionError) throw new Error(`Could not create the local ${role} browser session.`);
      await context.addCookies(authCookies.map(({ name, value }) => ({
        name,
        value,
        url: localAppUrl,
        httpOnly: true,
        secure: false,
        sameSite: "Lax" as const,
      })));
      await page.goto("/sell");
    }
    check(new URL(page.url()).origin).toBe(localAppUrl);

    const sessionResponse = await page.request.get("/api/auth/session");
    check(sessionResponse.status()).toBe(200);
    const session = await sessionResponse.json() as { signed_in: boolean; is_admin: boolean; email_verified: boolean };
    check(session.signed_in).toBe(true);
    check(session.is_admin).toBe(role === "admin");
    check(session.email_verified).toBe(role !== "unverified");

    const sessionCookies = (await context.cookies(localAppUrl)).filter(({ name }) => name.includes("auth-token"));
    check(sessionCookies.length).toBeGreaterThan(0);
    check(sessionCookies.every(({ httpOnly }) => httpOnly)).toBe(true);
    const browserStorage = await page.evaluate(() => JSON.stringify({
      local: Object.fromEntries(Array.from({ length: localStorage.length }, (_, index) => {
        const key = localStorage.key(index) ?? "";
        return [key, localStorage.getItem(key)];
      })),
      session: Object.fromEntries(Array.from({ length: sessionStorage.length }, (_, index) => {
        const key = sessionStorage.key(index) ?? "";
        return [key, sessionStorage.getItem(key)];
      })),
    }));
    check(browserStorage).not.toMatch(/access_token|refresh_token|sb-[^"]*auth-token/i);
    return persona;
  };

  const listOwnListings = async (sellerId: string) => {
    const { data, error } = await service.from("listings")
      .select("id,seller_id,title,status,images,seller_notes")
      .eq("seller_id", sellerId);
    if (error) cleanupFailures.push(`listing discovery failed: ${error.message}`);
    return data ?? [];
  };

  try {
    const seller = await createPersona("seller");
    const seller2 = await createPersona("seller2");
    const buyer = await createPersona("buyer");
    const admin = await createPersona("admin");
    const outsider = await createPersona("outsider");
    const unverified = await createPersona("unverified");

    const motorolaImage = await createFixtureImage(tempDirectory, "motorola", "#2f5e83", "#ed9b40", 0);
    const motorolaDetailImage = await createFixtureImage(tempDirectory, "motorola-detail", "#1d3b4f", "#f4f1de", 4);
    const samsungImage = await createFixtureImage(tempDirectory, "samsung", "#476c54", "#d95763", 1);
    const oneplusImage = await createFixtureImage(tempDirectory, "oneplus", "#5b4b8a", "#8fd14f", 2);
    const motorolaTitle = "Motorola Edge 2022 8 GB RAM 128 GB";
    const samsungTitle = "Samsung Galaxy S8 64 GB";
    const oneplusTitle = "OnePlus Nord 3 16 GB RAM 256 GB";

    await seller.page.goto("/sell");
    check(seller.page.getByText("Marketplace setup is incomplete")).toHaveCount(0);
    await seller.page.getByLabel("Category").selectOption("Phones");
    await seller.page.getByLabel("Device type").selectOption("Smartphone");
    await seller.page.getByLabel("Brand").fill("Motorola");
    await seller.page.getByLabel("Model").fill("Edge 2022");
    await seller.page.getByLabel("Variant or specs").fill("8 GB RAM 128 GB");
    await seller.page.getByLabel("Condition").selectOption("Good");
    await seller.page.getByLabel("Price (PKR)").fill("315000");
    await seller.page.getByLabel("City").selectOption("Karachi");
    await seller.page.getByLabel("Area").fill("Phase 7 QA fixture");
    await seller.page.getByLabel("PTA status").selectOption("Unknown");
    await seller.page.getByLabel("Seller notes").fill(sellerNotes);
    await seller.page.locator('input[type="file"]').setInputFiles([motorolaImage, motorolaDetailImage]);
    await check(seller.page.getByText("2 of 10 selected", { exact: true })).toBeVisible();
    await seller.page.getByRole("button", { name: "Publish listing" }).click();
    await check(seller.page).toHaveURL(/\/seller\/listings\?submitted=1$/);
    await check(seller.page.getByText("Your listing was submitted successfully.")).toBeVisible();
    await check(seller.page.getByRole("heading", { name: motorolaTitle })).toBeVisible();

    const { data: sellerListings, error: sellerListingsError } = await service.from("listings")
      .select("id,seller_id,title,status,images")
      .eq("seller_id", seller.id)
      .eq("seller_notes", sellerNotes);
    if (sellerListingsError) throw new Error("Could not verify the seller-created listing in the local database.");
    if (sellerListings?.length !== 1) throw new Error("Expected exactly one listing row for the browser-created seller note.");
    const motorolaListing = sellerListings[0];
    fixtureListingIds.push(motorolaListing.id);
    const motorolaPaths = motorolaListing.images ?? [];
    storageObjects.push(...motorolaPaths.map((path) => ({ bucket: "listing-images" as const, path })));
    check(motorolaListing.seller_id).toBe(seller.id);
    check(motorolaListing.title).toBe(motorolaTitle);
    check(motorolaListing.status).toBe("active");
    check(motorolaPaths).toHaveLength(2);
    check(motorolaPaths.every((path) => path.startsWith(`${seller.id}/`))).toBe(true);

    const sqlListing = runLocalSql(databaseUrl, `
      select id::text, seller_id::text, title, status, array_to_string(images, ',')
      from public.listings
      where seller_id = ${sqlLiteral(seller.id)}
        and seller_notes = ${sqlLiteral(sellerNotes)};
    `);
    const [sqlListingId, sqlSellerId, sqlTitle, sqlStatus, sqlImagePath] = sqlListing.split("\t");
    check(sqlListingId).toBe(motorolaListing.id);
    check(sqlSellerId).toBe(seller.id);
    check(sqlTitle).toBe(motorolaTitle);
    check(sqlStatus).toBe("active");
    check(sqlImagePath.split(",")).toEqual(motorolaPaths);
    const imageEvidence = runLocalSql(databaseUrl, `
      select
        (select count(*) from storage.objects
          where bucket_id = 'listing-images'
            and name in (${sqlLiteral(motorolaPaths[0])}, ${sqlLiteral(motorolaPaths[1])})),
        (select count(*) from public.listing_image_fingerprints
          where owner_id = ${sqlLiteral(seller.id)}
            and storage_path in (${sqlLiteral(motorolaPaths[0])}, ${sqlLiteral(motorolaPaths[1])})
            and listing_id = ${sqlLiteral(motorolaListing.id)});
    `);
    check(imageEvidence).toBe("2\t2");

    const samsungBytes = await readFile(samsungImage);
    const signResponse = await seller.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: samsungBytes.byteLength },
    });
    check(signResponse.status()).toBe(200);
    const signed = await signResponse.json() as { path: string; upload_url: string };
    storageObjects.push({ bucket: "listing-uploads", path: signed.path });
    check(new URL(signed.upload_url).origin).toBe(localSupabaseUrl);
    const transfer = await fetch(signed.upload_url, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
      body: samsungBytes,
    });
    check(transfer.ok).toBe(true);
    const finalizeResponse = await seller.page.request.post("/api/uploads/finalize", {
      data: { path: signed.path },
    });
    check(finalizeResponse.status()).toBe(200);
    const finalized = await finalizeResponse.json() as { path: string };
    storageObjects.push({ bucket: "listing-images", path: finalized.path });
    const samsungCreate = await seller.page.request.post("/api/listings", {
      data: {
        brand: "Samsung",
        model: "Galaxy S8",
        category: "Phones",
        subcategory: "Smartphone",
        variant: "64 GB",
        condition: "Good",
        price_pkr: 28000,
        city: "Karachi",
        area: "Phase 7 QA fixture",
        pta_status: "Unknown",
        imei_last_four: "",
        seller_notes: samsungNotes,
        images: [finalized.path],
      },
    });
    check(samsungCreate.status()).toBe(201);
    const samsungResult = await samsungCreate.json() as { listing: { id: string; title: string } };
    fixtureListingIds.push(samsungResult.listing.id);
    check(samsungResult.listing.title).toBe(samsungTitle);
    const { data: samsungRows, error: samsungRowsError } = await service.from("listings")
      .select("id,seller_id,status,images")
      .eq("id", samsungResult.listing.id)
      .eq("seller_notes", samsungNotes);
    if (samsungRowsError || samsungRows?.length !== 1) {
      throw new Error("Could not verify the local Samsung cross-brand listing fixture.");
    }
    storageObjects.push(...(samsungRows[0].images ?? []).map((path) => ({ bucket: "listing-images" as const, path })));
    check(samsungRows[0].seller_id).toBe(seller.id);
    check(samsungRows[0].status).toBe("active");

    const oneplusBytes = await readFile(oneplusImage);
    const oneplusSign = await seller.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: oneplusBytes.byteLength },
    });
    check(oneplusSign.status()).toBe(200);
    const oneplusSigned = await oneplusSign.json() as { path: string; upload_url: string };
    storageObjects.push({ bucket: "listing-uploads", path: oneplusSigned.path });
    const oneplusTransfer = await fetch(oneplusSigned.upload_url, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
      body: oneplusBytes,
    });
    check(oneplusTransfer.ok).toBe(true);
    const oneplusFinalize = await seller.page.request.post("/api/uploads/finalize", {
      data: { path: oneplusSigned.path },
    });
    check(oneplusFinalize.status()).toBe(200);
    const oneplusFinalized = await oneplusFinalize.json() as { path: string };
    storageObjects.push({ bucket: "listing-images", path: oneplusFinalized.path });
    const oneplusCreate = await seller.page.request.post("/api/listings", {
      data: {
        brand: "OnePlus",
        model: "Nord 3",
        category: "Phones",
        subcategory: "Smartphone",
        variant: "16 GB RAM 256 GB",
        condition: "Good",
        price_pkr: 120000,
        city: "Multan",
        area: "Phase 7 QA fixture",
        pta_status: "Unknown",
        imei_last_four: "",
        seller_notes: oneplusNotes,
        images: [oneplusFinalized.path],
      },
    });
    check(oneplusCreate.status()).toBe(201);
    const oneplusResult = await oneplusCreate.json() as { listing: { id: string; title: string } };
    fixtureListingIds.push(oneplusResult.listing.id);
    check(oneplusResult.listing.title).toBe(oneplusTitle);
    const { data: oneplusRows, error: oneplusRowsError } = await service.from("listings")
      .select("id,seller_id,status,images")
      .eq("id", oneplusResult.listing.id)
      .eq("seller_notes", oneplusNotes);
    if (oneplusRowsError || oneplusRows?.length !== 1) {
      throw new Error("Could not verify the local OnePlus expiry listing fixture.");
    }
    storageObjects.push(...(oneplusRows[0].images ?? []).map((path: string) => ({ bucket: "listing-images" as const, path })));
    check(oneplusRows[0].seller_id).toBe(seller.id);
    check(oneplusRows[0].status).toBe("active");

    // Reusing an existing photo must park the listing for a human instead of
    // publishing it automatically.
    const duplicateBytes = await readFile(motorolaImage);
    const duplicateSign = await seller.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: duplicateBytes.byteLength },
    });
    check(duplicateSign.status()).toBe(200);
    const duplicateSigned = await duplicateSign.json() as { path: string; upload_url: string };
    storageObjects.push({ bucket: "listing-uploads", path: duplicateSigned.path });
    const duplicateTransfer = await fetch(duplicateSigned.upload_url, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
      body: duplicateBytes,
    });
    check(duplicateTransfer.ok).toBe(true);
    const duplicateFinalize = await seller.page.request.post("/api/uploads/finalize", {
      data: { path: duplicateSigned.path },
    });
    check(duplicateFinalize.status()).toBe(200);
    const duplicateFinalized = await duplicateFinalize.json() as { path: string };
    storageObjects.push({ bucket: "listing-images", path: duplicateFinalized.path });
    const duplicateTitle = "Motorola Edge Duplicate Probe";
    const duplicateNotes = `Duplicate photo probe ${fixtureId()}`;
    const duplicateCreate = await seller.page.request.post("/api/listings", {
      data: {
        brand: "Motorola",
        model: "Edge Duplicate Probe",
        category: "Phones",
        subcategory: "Smartphone",
        condition: "Good",
        price_pkr: 315000,
        city: "Karachi",
        area: "Phase 7 QA fixture",
        pta_status: "Unknown",
        imei_last_four: "",
        seller_notes: duplicateNotes,
        images: [duplicateFinalized.path],
      },
    });
    check(duplicateCreate.status()).toBe(201);
    const duplicateResult = await duplicateCreate.json() as { listing: { id: string; status: string } };
    fixtureListingIds.push(duplicateResult.listing.id);
    check(duplicateResult.listing.status).toBe("pending_review");
    check(runLocalSql(databaseUrl, `
      select status || '|' || case when requires_manual_review then 'flagged' else 'clear' end
      from public.listings where id = ${sqlLiteral(duplicateResult.listing.id)};
    `)).toBe("pending_review|flagged");

    // A listing that advertises off-platform contact details is refused before
    // it is ever created.
    const rejectedBytes = await readFile(motorolaImage);
    const rejectedSign = await seller.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: rejectedBytes.byteLength },
    });
    check(rejectedSign.status()).toBe(200);
    const rejectedSigned = await rejectedSign.json() as { path: string; upload_url: string };
    storageObjects.push({ bucket: "listing-uploads", path: rejectedSigned.path });
    const rejectedTransfer = await fetch(rejectedSigned.upload_url, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
      body: rejectedBytes,
    });
    check(rejectedTransfer.ok).toBe(true);
    const rejectedFinalize = await seller.page.request.post("/api/uploads/finalize", {
      data: { path: rejectedSigned.path },
    });
    check(rejectedFinalize.status()).toBe(200);
    const rejectedFinalized = await rejectedFinalize.json() as { path: string };
    const rejectedNotes = `Message me on WhatsApp 03001234567 about this device ${randomUUID()}`;
    const rejectedCreate = await seller.page.request.post("/api/listings", {
      data: {
        brand: "Motorola",
        model: "Edge 2022",
        category: "Phones",
        subcategory: "Smartphone",
        condition: "Good",
        price_pkr: 315000,
        city: "Karachi",
        area: "Phase 7 QA fixture",
        pta_status: "Unknown",
        imei_last_four: "",
        seller_notes: rejectedNotes,
        images: [rejectedFinalized.path],
      },
    });
    check(rejectedCreate.status()).toBe(422);
    const rejectedBody = await rejectedCreate.json() as { error?: { code?: string; message?: string } };
    check(rejectedBody.error?.code).toBe("AUTO_REVIEW_REJECTED");
    check((rejectedBody.error?.message ?? "").includes("phone numbers")).toBe(true);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.listings where seller_notes = ${sqlLiteral(rejectedNotes)};
    `)).toBe("0");
    const rejectedArtifact = await service.storage.from("listing-images").download(rejectedFinalized.path);
    check(rejectedArtifact.error).not.toBeNull();

    await admin.page.goto("/admin");
    check(admin.page.getByRole("heading", { name: "Trust and safety" })).toBeVisible();
    const approveListing = async (title: string, listingId: string, expectedCount = "1") => {
      const pendingCard = admin.page.locator("article").filter({ hasText: title });
      await check(pendingCard).toHaveCount(1);
      await pendingCard.getByRole("button", { name: "Approve listing" })
        .locator("..")
        .getByLabel("Audit reason")
        .fill(`Local UI approval ${randomUUID()}`);
      await pendingCard.getByRole("button", { name: "Approve listing" }).click();
      await check(pendingCard).toHaveCount(0);
      const actionCount = runLocalSql(databaseUrl, `
        select count(*) from public.moderation_actions
        where actor_id = ${sqlLiteral(admin.id)}
          and target_type = 'listing'
          and target_id = ${sqlLiteral(listingId)}
          and action = 'approve_listing';
      `);
      check(actionCount).toBe(expectedCount);
    };
    await approveListing(duplicateTitle, duplicateResult.listing.id);
    check(runLocalSql(databaseUrl, `
      select status from public.listings where id = ${sqlLiteral(duplicateResult.listing.id)};
    `)).toBe("active");
    runLocalSql(databaseUrl, `
      update public.listings set status = 'removed' where id = ${sqlLiteral(duplicateResult.listing.id)};
    `);
    const activeStatus = runLocalSql(databaseUrl, `
      select count(*) from public.listings
      where id = any(${sqlUuidArray([motorolaListing.id, samsungResult.listing.id, oneplusResult.listing.id])})
        and status = 'active';
    `);
    check(activeStatus).toBe("3");

    const seller2Image = await createFixtureImage(tempDirectory, "pixel", "#33475b", "#dfb45f", 3);
    const seller2Notes = `Phase 7 suspension fixture ${fixtureId()}`;
    const seller2Title = "Google Pixel 7 128 GB";
    const seller2Bytes = await readFile(seller2Image);
    const seller2Sign = await seller2.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: seller2Bytes.byteLength },
    });
    check(seller2Sign.status()).toBe(200);
    const seller2Signed = await seller2Sign.json() as { path: string; upload_url: string };
    storageObjects.push({ bucket: "listing-uploads", path: seller2Signed.path });
    const seller2Transfer = await fetch(seller2Signed.upload_url, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg", "x-upsert": "false" },
      body: seller2Bytes,
    });
    check(seller2Transfer.ok).toBe(true);
    const seller2Finalize = await seller2.page.request.post("/api/uploads/finalize", {
      data: { path: seller2Signed.path },
    });
    check(seller2Finalize.status()).toBe(200);
    const seller2Finalized = await seller2Finalize.json() as { path: string };
    storageObjects.push({ bucket: "listing-images", path: seller2Finalized.path });
    const seller2Create = await seller2.page.request.post("/api/listings", {
      data: {
        brand: "Google",
        model: "Pixel 7",
        category: "Phones",
        subcategory: "Smartphone",
        variant: "128 GB",
        condition: "Good",
        price_pkr: 95000,
        city: "Islamabad",
        area: "Phase 7 QA fixture",
        pta_status: "Unknown",
        imei_last_four: "",
        seller_notes: seller2Notes,
        images: [seller2Finalized.path],
      },
    });
    check(seller2Create.status()).toBe(201);
    const seller2Listing = await seller2Create.json() as { listing: { id: string; title: string } };
    fixtureListingIds.push(seller2Listing.listing.id);
    check(seller2Listing.listing.title).toBe(seller2Title);
    check(runLocalSql(databaseUrl, `
      select status from public.listings where id = ${sqlLiteral(seller2Listing.listing.id)};
    `)).toBe("active");
    const seller2Contact = await buyer.page.request.post("/api/conversations", {
      data: { listing_id: seller2Listing.listing.id },
    });
    check(seller2Contact.status()).toBe(201);
    const seller2ConversationId = (await seller2Contact.json() as { conversation_id: string }).conversation_id;
    conversationIds.push(seller2ConversationId);

    const suspendSeller2 = await admin.page.request.post("/api/admin/actions", {
      data: { action: "suspend_seller", target_id: seller2.id, reason: `Local suspension ${randomUUID()}` },
    });
    check(suspendSeller2.status()).toBe(200);
    check(runLocalSql(databaseUrl, `
      select s.status, l.status, c.status
      from public.seller_profiles s
      join public.listings l on l.seller_id = s.user_id
      join public.conversations c on c.seller_id = s.user_id
      where s.user_id = ${sqlLiteral(seller2.id)}
        and l.id = ${sqlLiteral(seller2Listing.listing.id)}
        and c.id = ${sqlLiteral(seller2ConversationId)};
    `)).toBe("suspended\tremoved\tclosed");
    const suspendedListingVisit = await outsider.page.goto(`/listing/${seller2Listing.listing.id}`);
    check(suspendedListingVisit?.status()).toBe(404);
    await outsider.page.goto("/search?q=Google%20Pixel%207");
    await check(outsider.page.locator("article").filter({ hasText: seller2Title })).toHaveCount(0);
    const suspendedThread = await buyer.page.goto(`/messages/${seller2ConversationId}`);
    check(suspendedThread?.status()).toBe(200);
    await check(buyer.page.getByText("This conversation is closed because the listing is no longer active.", { exact: true })).toBeVisible();
    await check(buyer.page.locator("textarea")).toBeDisabled();
    await seller2.page.goto("/seller/listings");
    await check(seller2.page.getByRole("alert").filter({ hasText: "This account cannot publish or manage listing images." }))
      .toHaveText("This account cannot publish or manage listing images.");
    const suspendedUpload = await seller2.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: seller2Bytes.byteLength },
    });
    check(suspendedUpload.status()).toBe(403);
    const suspendedUploadBody = await suspendedUpload.json() as { error?: { code?: string; message?: string } };
    check(suspendedUploadBody.error?.code).toBe("ACCOUNT_SUSPENDED");
    check(suspendedUploadBody.error?.message).toBe("This account cannot publish or manage listing images.");
    const suspendedPublish = await seller2.page.request.post("/api/listings", {
      data: {
        brand: "Google",
        model: "Pixel 7 Pro",
        category: "Phones",
        subcategory: "Smartphone",
        variant: "256 GB",
        condition: "Good",
        price_pkr: 130000,
        city: "Islamabad",
        area: "Phase 7 QA fixture",
        pta_status: "Unknown",
        imei_last_four: "",
        seller_notes: seller2Notes,
        images: [seller2Finalized.path],
      },
    });
    check(suspendedPublish.status()).toBe(403);
    const suspendedPublishBody = await suspendedPublish.json() as { error?: { code?: string; message?: string } };
    check(suspendedPublishBody.error?.code).toBe("ACCOUNT_SUSPENDED");
    check(suspendedPublishBody.error?.message).toBe("This account cannot publish or manage listing images.");
    check(runLocalSql(databaseUrl, `
      select count(*) from public.listings where seller_id = ${sqlLiteral(seller2.id)};
    `)).toBe("1");

    const restoreSeller2 = await admin.page.request.post("/api/admin/actions", {
      data: { action: "restore_seller", target_id: seller2.id, reason: `Local restore ${randomUUID()}` },
    });
    check(restoreSeller2.status()).toBe(200);
    check(runLocalSql(databaseUrl, `
      select status from public.seller_profiles where user_id = ${sqlLiteral(seller2.id)};
    `)).toBe("pending");
    const restoredUpload = await seller2.page.request.post("/api/uploads/sign", {
      data: { content_type: "image/jpeg", size: seller2Bytes.byteLength },
    });
    check(restoredUpload.status()).toBe(200);

    const publicContext = await browser.newContext();
    contexts.push(publicContext);
    const publicPage = await publicContext.newPage();
    await publicPage.goto("/search?q=Samsung%20Galaxy%20S8");
    const publicSamsungCard = publicPage.locator("article").filter({ hasText: samsungTitle });
    await check(publicSamsungCard).toBeVisible();
    await publicPage.goto("/search?q=Motorola%20Edge%202022");
    await check(publicPage.locator("article").filter({ hasText: motorolaTitle })).toBeVisible();
    await publicPage.goto("/search?q=OnePlus%20Nord%203");
    const freshOneplusCard = publicPage.locator("article").filter({ hasText: oneplusTitle });
    await check(freshOneplusCard).toBeVisible();
    await check(freshOneplusCard.getByText("Listed today", { exact: true })).toBeVisible();
    runLocalSql(databaseUrl, `
      update public.listings set created_at = now() - interval '3 days'
      where id = ${sqlLiteral(oneplusResult.listing.id)};
    `);
    await publicPage.reload();
    await check(publicPage.locator("article").filter({ hasText: oneplusTitle }).getByText("Listed 3 days ago", { exact: true })).toBeVisible();

    await publicPage.locator("#marketplace-search").click();
    const recentSearches = publicPage.getByRole("region", { name: "Recent searches" });
    await check(recentSearches).toBeVisible();
    await check(recentSearches.getByRole("link", { name: "OnePlus Nord 3", exact: true })).toBeVisible();
    await check(recentSearches.getByRole("link", { name: "Motorola Edge 2022", exact: true })).toBeVisible();
    await check(recentSearches.getByRole("link", { name: "Samsung Galaxy S8", exact: true })).toBeVisible();
    await recentSearches.getByRole("link", { name: "Motorola Edge 2022", exact: true }).click();
    await check(publicPage).toHaveURL(new RegExp("/search\\?q=Motorola%20Edge%202022$"));
    await check(publicPage.locator("article").filter({ hasText: motorolaTitle })).toBeVisible();

    await publicPage.setViewportSize({ width: 390, height: 844 });
    await publicPage.goto("/search");
    const browseCards = publicPage.locator("article");
    await check(await browseCards.count() >= 2).toBe(true);
    await check(publicPage.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
    await publicPage.getByRole("button", { name: "Grid view" }).click();
    await check(publicPage.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
    const gridFirst = await browseCards.nth(0).boundingBox();
    const gridSecond = await browseCards.nth(1).boundingBox();
    check(gridFirst === null || gridSecond === null).toBe(false);
    check(Math.abs((gridFirst?.y ?? 0) - (gridSecond?.y ?? 0)) < 2).toBe(true);
    check((gridSecond?.x ?? 0) > (gridFirst?.x ?? 0)).toBe(true);
    await publicPage.reload();
    await check(publicPage.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
    const reloadedFirst = await browseCards.nth(0).boundingBox();
    const reloadedSecond = await browseCards.nth(1).boundingBox();
    check(Math.abs((reloadedFirst?.y ?? 0) - (reloadedSecond?.y ?? 0)) < 2).toBe(true);
    await publicPage.getByRole("button", { name: "List view" }).click();
    const listFirst = await browseCards.nth(0).boundingBox();
    const listSecond = await browseCards.nth(1).boundingBox();
    check((listSecond?.y ?? 0) > (listFirst?.y ?? 0)).toBe(true);
    await publicPage.setViewportSize({ width: 1280, height: 720 });

    const sitemapResponse = await outsider.page.request.get(`${localAppUrl}/sitemap.xml`);
    check(sitemapResponse.status()).toBe(200);
    const sitemapXml = await sitemapResponse.text();
    check(sitemapXml).toContain("<urlset");
    for (const listingId of [motorolaListing.id, samsungResult.listing.id, oneplusResult.listing.id]) {
      check(sitemapXml).toContain(`<loc>${localAppUrl}/listing/${listingId}</loc>`);
    }
    check(sitemapXml).not.toContain(`/listing/${seller2Listing.listing.id}`);
    const robotsResponse = await outsider.page.request.get(`${localAppUrl}/robots.txt`);
    check(robotsResponse.status()).toBe(200);
    const robotsText = await robotsResponse.text();
    check(robotsText).toContain(`Sitemap: ${localAppUrl}/sitemap.xml`);
    check(robotsText).toContain("Disallow: /messages");
    check(robotsText).toContain("Disallow: /searches");
    check(robotsText).toContain("Disallow: /admin");

    const listingHtml = await (await outsider.page.request.get(`${localAppUrl}/listing/${motorolaListing.id}`)).text();
    const jsonLdMatch = listingHtml.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/);
    check(jsonLdMatch).not.toBeNull();
    const product = JSON.parse(jsonLdMatch![1]!) as {
      "@context": string;
      "@type": string;
      name: string;
      image: string[];
      brand: { "@type": string; name: string };
      offers: { url: string; priceCurrency: string; price: number; availability: string; itemCondition: string };
      datePosted: string;
    };
    check(product["@context"]).toBe("https://schema.org");
    check(product["@type"]).toBe("Product");
    check(product.name).toBe(motorolaTitle);
    check(product.brand.name).toBe("Motorola");
    check(product.offers.url).toBe(`${localAppUrl}/listing/${motorolaListing.id}`);
    check(product.offers.priceCurrency).toBe("PKR");
    check(product.offers.price).toBe(315000);
    check(product.offers.availability).toBe("https://schema.org/InStock");
    check(product.offers.itemCondition).toBe("https://schema.org/UsedCondition");
    check(product.image).toHaveLength(2);
    check(product.image.every((image) => image.startsWith(`${localSupabaseUrl}/storage/v1/object/public/listing-images/`))).toBe(true);
    const motorolaCreatedEpoch = runLocalSql(databaseUrl, `
      select floor(extract(epoch from created_at))::bigint
      from public.listings where id = ${sqlLiteral(motorolaListing.id)};
    `);
    check(Math.floor(Date.parse(product.datePosted) / 1000)).toBe(Number(motorolaCreatedEpoch));

    await buyer.page.goto("/search?q=Motorola%20Edge%202022");
    const motorolaCard = buyer.page.locator("article").filter({ hasText: motorolaTitle });
    await check(motorolaCard).toBeVisible();
    await check(motorolaCard).toContainText("315,000");
    await check(motorolaCard).toContainText("Karachi");
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);
    await motorolaCard.getByRole("link").click();
    await check(buyer.page).toHaveURL(new RegExp(`/listing/${motorolaListing.id}$`));
    await check(buyer.page.getByRole("heading", { name: motorolaTitle })).toBeVisible();
    await check(buyer.page.getByText("PKR 315,000")).toBeVisible();
    await check(buyer.page.getByText("Phase 7 QA fixture, Karachi", { exact: true })).toBeVisible();
    await check(buyer.page.locator("dt").filter({ hasText: "Listed" })).toBeVisible();
    await check(buyer.page.getByText("today", { exact: true })).toBeVisible();
    const listingImage = buyer.page.locator(`img[alt="${motorolaTitle}, photo 1"]`);
    await check(listingImage).toBeVisible();
    const imageWidth = await listingImage.evaluate(async (image) => {
      await (image as HTMLImageElement).decode();
      return (image as HTMLImageElement).naturalWidth;
    });
    check(imageWidth).toBeGreaterThan(0);

    const moreFromSeller = buyer.page.getByRole("region", { name: "More from this seller" });
    await check(moreFromSeller.getByRole("heading", { name: "More from this seller" })).toBeVisible();
    await check(moreFromSeller.locator("article")).toHaveCount(2);
    await check(moreFromSeller.locator("article").filter({ hasText: samsungTitle })).toHaveCount(1);
    await check(moreFromSeller.locator("article").filter({ hasText: oneplusTitle })).toHaveCount(1);
    await check(moreFromSeller.locator("article").filter({ hasText: motorolaTitle })).toHaveCount(0);

    const shareUrl = `${localAppUrl}/listing/${motorolaListing.id}`;
    const whatsappShare = buyer.page.getByRole("link", { name: "Share on WhatsApp" });
    await check(whatsappShare).toBeVisible();
    const whatsappHref = await whatsappShare.getAttribute("href");
    check(whatsappHref).toMatch(/^https:\/\/wa\.me\/\?text=/);
    check(new URL(whatsappHref ?? "").searchParams.get("text"))
      .toBe(`${motorolaTitle} · PKR 315,000 · Karachi · ${shareUrl}`);
    check(await buyer.page.locator('link[rel="canonical"]').getAttribute("href")).toBe(shareUrl);
    check(await buyer.page.locator('meta[property="og:title"]').getAttribute("content")).toBe(motorolaTitle);
    const ogImage = await buyer.page.locator('meta[property="og:image"]').getAttribute("content");
    check(ogImage?.startsWith(`${localSupabaseUrl}/storage/v1/object/public/listing-images/`)).toBe(true);
    const ogImageResponse = await buyer.page.request.get(ogImage ?? "");
    check(ogImageResponse.status()).toBe(200);
    check(ogImageResponse.headers()["content-type"] ?? "").toMatch(/^image\//);
    await buyer.page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await buyer.page.getByRole("button", { name: "Copy link" }).click();
    await check(buyer.page.getByText("Link copied to your clipboard.", { exact: true })).toBeVisible();
    check(await buyer.page.evaluate(() => navigator.clipboard.readText())).toBe(shareUrl);

    const unverifiedListingResponse = await unverified.page.goto(`/listing/${motorolaListing.id}`);
    check(unverifiedListingResponse?.status()).toBe(200);
    await unverified.page.getByRole("button", { name: "Message seller" }).click();
    await check(unverified.page.getByRole("alert").filter({ hasText: "Confirm your email address before contacting sellers." }))
      .toHaveText("Confirm your email address before contacting sellers.");
    await check(unverified.page).toHaveURL(new RegExp(`/listing/${motorolaListing.id}$`));
    const unverifiedContact = await unverified.page.request.post("/api/conversations", {
      data: { listing_id: motorolaListing.id },
    });
    check(unverifiedContact.status()).toBe(403);
    const unverifiedContactBody = await unverifiedContact.json() as { error?: { code?: string; message?: string } };
    check(unverifiedContactBody.error?.code).toBe("EMAIL_NOT_VERIFIED");
    check(unverifiedContactBody.error?.message).toBe("Confirm your email address before contacting sellers.");
    check(runLocalSql(databaseUrl, `
      select count(*) from public.conversations where listing_id = ${sqlLiteral(motorolaListing.id)};
    `)).toBe("0");
    await check(unverified.page.getByRole("link", { name: "Resend the sign-in email" })).toHaveAttribute("href", "/auth");
    check(runLocalSql(databaseUrl, `
      select case when email_verified_at is null then 'unverified' else 'verified' end
      from public.profiles where id = ${sqlLiteral(unverified.id)};
    `)).toBe("unverified");
    await unverified.page.goto("/auth");
    await unverified.page.getByLabel("Email address").fill(unverified.email);
    await unverified.page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await check(unverified.page.getByRole("status").filter({ hasText: "If this address can sign in" }))
      .toHaveText("If this address can sign in, an email is on its way. Open the link to finish. If your email includes a 6-digit code, you can enter it below.");
    const signInCode = await waitForEmailCode(unverified.email);
    await unverified.page.getByLabel("6-digit code").fill(signInCode);
    const verifyResponsePromise = unverified.page.waitForResponse(
      (response) => response.url().endsWith("/api/auth/email/verify") && response.request().method() === "POST",
    );
    await unverified.page.getByRole("button", { name: "Verify code" }).click();
    const verifyResponse = await verifyResponsePromise;
    check(verifyResponse.status(), `Code verification replied ${verifyResponse.status()}: ${await verifyResponse.text()}`).toBe(200);
    await check(unverified.page).toHaveURL(/\/sell$/);
    const verifiedSession = await unverified.page.request.get("/api/auth/session");
    check(verifiedSession.status()).toBe(200);
    check((await verifiedSession.json() as { email_verified?: boolean }).email_verified).toBe(true);
    check(runLocalSql(databaseUrl, `
      select case when email_verified_at is null then 'unverified' else 'verified' end
      from public.profiles where id = ${sqlLiteral(unverified.id)};
    `)).toBe("verified");
    await unverified.page.goto(`/listing/${samsungResult.listing.id}`);
    await unverified.page.getByRole("button", { name: "Message seller" }).click();
    await check(unverified.page).toHaveURL(/\/messages\/[0-9a-f-]{36}$/i);
    const verifiedConversationPath = new URL(unverified.page.url()).pathname.split("/");
    const verifiedConversationId = verifiedConversationPath[verifiedConversationPath.length - 1];
    conversationIds.push(verifiedConversationId);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.conversations
      where id = ${sqlLiteral(verifiedConversationId)}
        and buyer_id = ${sqlLiteral(unverified.id)}
        and listing_id = ${sqlLiteral(samsungResult.listing.id)};
    `)).toBe("1");

    await buyer.page.getByRole("button", { name: "Message seller" }).click();
    await check(buyer.page).toHaveURL(/\/messages\/[0-9a-f-]{36}$/i);
    const conversationPath = new URL(buyer.page.url()).pathname.split("/");
    const conversationId = conversationPath[conversationPath.length - 1];
    conversationIds.push(conversationId);
    await buyer.page.getByLabel("Message", { exact: true }).fill(buyerMessage);
    await buyer.page.getByRole("button", { name: "Send message" }).click();
    await check(buyer.page.getByText(buyerMessage, { exact: true })).toBeVisible();
    const blockedContactDraft = "Call me on +92 300 1234567";
    const blockedMessageBox = buyer.page.getByLabel("Message", { exact: true });
    const hintIds = (await blockedMessageBox.getAttribute("aria-describedby"))?.trim().split(/\s+/) ?? [];
    check(hintIds).toHaveLength(1);
    await check(buyer.page.locator(`[id="${hintIds[0]}"]`)).toHaveText("Phone numbers, email addresses and identity numbers are blocked.");
    await check(blockedMessageBox).not.toHaveAttribute("aria-invalid", "true");
    await blockedMessageBox.fill(blockedContactDraft);
    await buyer.page.getByRole("button", { name: "Send message" }).click();
    await check(buyer.page.getByRole("alert").filter({ hasText: "Message could not be sent." }))
      .toHaveText("Message could not be sent. Check the conversation and avoid sharing contact or identity numbers.");
    const rejectedComposer = buyer.page.locator("textarea");
    await check(rejectedComposer).toHaveCount(1);
    await check(rejectedComposer).toHaveAttribute("aria-invalid", "true");
    const rejectedDescriptionIds = (await rejectedComposer.getAttribute("aria-describedby"))?.trim().split(/\s+/) ?? [];
    check(rejectedDescriptionIds).toHaveLength(2);
    await check(buyer.page.locator(`[id="${rejectedDescriptionIds[0]}"]`)).toHaveText("Phone numbers, email addresses and identity numbers are blocked.");
    await check(buyer.page.locator(`[id="${rejectedDescriptionIds[1]}"]`)).toHaveText("Message could not be sent. Check the conversation and avoid sharing contact or identity numbers.");
    await check(rejectedComposer).toHaveAccessibleDescription(/Phone numbers, email addresses and identity numbers are blocked\..*Message could not be sent\. Check the conversation and avoid sharing contact or identity numbers\./);
    await check(rejectedComposer).toHaveValue(blockedContactDraft);
    await check(rejectedComposer).toHaveAccessibleName("Message");
    check(runLocalSql(databaseUrl, `
      select count(*) from public.messages where conversation_id = ${sqlLiteral(conversationId)};
    `)).toBe("1");
    runLocalSql(databaseUrl, `
      insert into public.messages (conversation_id, sender_id, body, created_at)
      select ${sqlLiteral(conversationId)}, ${sqlLiteral(buyer.id)}, 'Rate check ' || series, now()
      from generate_series(1, 12) as series;
    `);
    const rateLimitedSend = await buyer.page.request.post(`/api/conversations/${conversationId}/messages`, {
      data: { body: "Trying again too soon." },
    });
    check(rateLimitedSend.status()).toBe(429);
    const rateLimitedBody = await rateLimitedSend.json() as { error?: { code?: string; message?: string } };
    check(rateLimitedBody.error?.code).toBe("MESSAGE_RATE_LIMITED");
    check(rateLimitedBody.error?.message).toBe("You are sending messages too quickly. Try again in a minute.");
    runLocalSql(databaseUrl, `
      delete from public.messages
      where conversation_id = ${sqlLiteral(conversationId)} and body like 'Rate check %';
    `);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.messages where conversation_id = ${sqlLiteral(conversationId)};
    `)).toBe("1");
    await publicPage.goto(`/listing/${motorolaListing.id}`);
    await check(publicPage.getByRole("link", { name: "Sign in", exact: true })).toBeVisible();
    const guestSession = await publicPage.request.get("/api/auth/session");
    check(guestSession.status()).toBe(200);
    const guestSessionBody = await guestSession.json() as { signed_in?: boolean };
    check(guestSessionBody.signed_in).toBe(false);
    await check(publicPage.getByRole("alert").filter({ hasText: "Could not check the current session." })).toHaveCount(0);
    await publicPage.getByRole("button", { name: "Message seller" }).click();
    await check(publicPage.getByRole("alert").filter({ hasText: "Sign in to contact a seller." }))
      .toHaveText("Sign in to contact a seller.");
    await check(publicPage.getByRole("link", { name: "Sign in to contact the seller" })).toHaveAttribute("href", "/auth");
    const guestContact = await publicPage.request.post("/api/conversations", { data: { listing_id: motorolaListing.id } });
    check(guestContact.status()).toBe(401);
    const guestContactBody = await guestContact.json() as { error?: { code?: string } };
    check(guestContactBody.error?.code).toBe("UNAUTHENTICATED");
    const guestThread = await publicPage.request.get(`/api/conversations/${conversationId}/messages`);
    check(guestThread.status()).toBe(401);
    const guestThreadBody = await guestThread.json() as { error?: { code?: string } };
    check(guestThreadBody.error?.code).toBe("UNAUTHENTICATED");
    const guestSearch = await publicPage.request.get("/api/search?q=Motorola%20Edge%202022");
    check(guestSearch.status()).toBe(200);
    await publicPage.goto("/messages");
    check(new URL(publicPage.url()).pathname).toBe("/auth");
    await publicContext.close();
    await check(buyer.page.getByText("PKR 315,000", { exact: true })).toBeVisible();
    await check(buyer.page.getByRole("link", { name: "View listing" })).toHaveAttribute("href", `/listing/${motorolaListing.id}`);
    await check(buyer.page.locator(`img[alt="${motorolaTitle} listing photo"]`)).toBeVisible();

    await buyer.page.goto("/messages");
    const buyerConversation = buyer.page.getByRole("link", { name: new RegExp(motorolaTitle) });
    await check(buyerConversation).toBeVisible();
    await check(buyer.page.getByText(`You: ${buyerMessage}`, { exact: true })).toBeVisible();
    await buyerConversation.click();
    await check(buyer.page.getByText(buyerMessage, { exact: true })).toBeVisible();

    await seller.page.goto("/messages");
    const sellerConversation = seller.page.getByRole("link", { name: new RegExp(motorolaTitle) });
    await check(sellerConversation).toBeVisible();
    await sellerConversation.click();
    await check(seller.page.getByText(buyerMessage, { exact: true })).toBeVisible();
    await check(seller.page.getByText("PKR 315,000", { exact: true })).toBeVisible();
    await check(seller.page.getByRole("link", { name: "View listing" })).toHaveAttribute("href", `/listing/${motorolaListing.id}`);
    await seller.page.getByLabel("Message", { exact: true }).fill(sellerReply);
    const sellerSend = seller.page.waitForResponse(
      (response) => response.request().method() === "POST"
        && response.url().endsWith(`/api/conversations/${conversationId}/messages`),
    );
    await seller.page.getByRole("button", { name: "Send message" }).click();
    const sellerSendResponse = await sellerSend;
    if (sellerSendResponse.status() !== 201) {
      console.info(`SELLER_SEND_DIAGNOSTICS=${JSON.stringify({
        status: sellerSendResponse.status(),
        body: (await sellerSendResponse.text()).slice(0, 400),
      })}`);
    }
    check(sellerSendResponse.status()).toBe(201);
    await check(seller.page.getByText(sellerReply, { exact: true })).toBeVisible();
    check(runLocalSql(databaseUrl, `
      select count(*), count(*) filter (
        where sender_id = ${sqlLiteral(seller.id)} and body = ${sqlLiteral(sellerReply)}
      )
      from public.messages
      where conversation_id = ${sqlLiteral(conversationId)};
    `)).toBe("2\t1");

    await buyer.page.bringToFront();
    await buyer.page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await check(buyer.page.getByText(sellerReply, { exact: true })).toBeVisible();

    await buyer.page.goto("/messages");
    await check(buyer.page.getByText(`Seller: ${sellerReply}`, { exact: true })).toBeVisible();
    await seller.page.goto("/messages");
    await check(seller.page.getByText(`You: ${sellerReply}`, { exact: true })).toBeVisible();

    runLocalSql(databaseUrl, `
      insert into public.messages (conversation_id, sender_id, body, created_at)
      select ${sqlLiteral(conversationId)}, ${sqlLiteral(buyer.id)}, 'History filler ' || series,
             timestamptz '2026-01-01T00:00:00Z' + series * interval '1 minute'
      from generate_series(1, 101) as series;
    `);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.messages where conversation_id = ${sqlLiteral(conversationId)};
    `)).toBe("103");

    const buyerRevisitResponse = await buyer.page.goto(`/messages/${conversationId}`);
    const buyerReply = buyer.page.getByText(sellerReply, { exact: true });
    if (buyerRevisitResponse?.status() !== 200 || await buyerReply.count() === 0) {
      const buyerMessageApi = await buyer.page.request.get(`/api/conversations/${conversationId}/messages`);
      console.info(`BUYER_REVISIT_DIAGNOSTICS=${JSON.stringify({
        status: buyerRevisitResponse?.status() ?? null,
        url: buyer.page.url(),
        messageRows: await buyer.page.locator('ol[aria-label="Conversation messages"] li').count(),
        body: (await buyer.page.locator("body").innerText()).slice(0, 600),
        dbRows: runLocalSql(databaseUrl, `
          select coalesce(string_agg(sender_id::text || ':' || body, ' ;; ' order by created_at), '')
          from public.messages
          where conversation_id = ${sqlLiteral(conversationId)};
        `),
        apiStatus: buyerMessageApi.status(),
        apiBody: (await buyerMessageApi.text()).slice(0, 600),
        errors: buyer.errors.slice(-5),
      })}`);
    }
    check(buyerRevisitResponse?.status()).toBe(200);
    await check(buyerReply).toBeVisible();
    await check(buyer.page.getByRole("list", { name: "Conversation messages" }).getByRole("listitem")).toHaveCount(100);
    await check(buyer.page.getByText("History filler 101", { exact: true })).toBeVisible();
    await check(buyer.page.getByText("History filler 1", { exact: true })).toHaveCount(0);
    const threadResponse = await buyer.page.request.get(`/api/conversations/${conversationId}/messages`);
    check(threadResponse.status()).toBe(200);
    const thread = (await threadResponse.json() as { messages: { body: string }[] }).messages;
    check(thread).toHaveLength(100);
    check(thread[thread.length - 1]?.body).toBe(sellerReply);
    check(thread.some((message) => message.body === "History filler 1")).toBe(false);
    const outsiderResponse = await outsider.page.goto(`/messages/${conversationId}`);
    check(outsiderResponse?.status()).toBe(404);
    await check(outsider.page.getByText(buyerMessage, { exact: true })).toHaveCount(0);
    await check(outsider.page.getByText(sellerReply, { exact: true })).toHaveCount(0);

    const buyerListingRevisit = await buyer.page.goto(`/listing/${motorolaListing.id}`);
    check(buyerListingRevisit?.status()).toBe(200);
    const continueConversation = buyer.page.getByRole("link", { name: "Continue conversation" });
    await check(continueConversation).toBeVisible();
    await check(continueConversation).toHaveAttribute("href", `/messages/${conversationId}`);
    await check(buyer.page.getByRole("button", { name: "Message seller" })).toHaveCount(0);
    const sellerSelfContact = await seller.page.request.post("/api/conversations", {
      data: { listing_id: motorolaListing.id },
    });
    check(sellerSelfContact.status()).toBe(400);
    const sellerSelfBody = await sellerSelfContact.json() as { error?: { code?: string } };
    check(sellerSelfBody.error?.code).toBe("CONVERSATION_FAILED");
    check(runLocalSql(databaseUrl, `
      select count(*) from public.conversations
      where listing_id = ${sqlLiteral(motorolaListing.id)};
    `)).toBe("1");

    const sellerOwnListing = await seller.page.goto(`/listing/${motorolaListing.id}`);
    check(sellerOwnListing?.status()).toBe(200);
    await check(seller.page.getByRole("heading", { name: "This is your listing" })).toBeVisible();
    await check(seller.page.getByRole("link", { name: "Edit listing" }))
      .toHaveAttribute("href", `/sell/${motorolaListing.id}`);
    await check(seller.page.getByRole("button", { name: "Message seller" })).toHaveCount(0);

    const outsiderListingView = await outsider.page.goto(`/listing/${motorolaListing.id}`);
    check(outsiderListingView?.status()).toBe(200);
    await check(outsider.page.getByRole("button", { name: "Message seller" })).toBeVisible();
    await check(outsider.page.getByRole("heading", { name: "This is your listing" })).toHaveCount(0);
    await check(outsider.page.getByRole("link", { name: "Continue conversation" })).toHaveCount(0);

    const { data: conversationRows, error: conversationError } = await service.from("conversations")
      .select("id")
      .eq("id", conversationId);
    if (conversationError || conversationRows?.length !== 1) {
      throw new Error("Could not verify the local browser-created conversation.");
    }

    await buyer.page.goto(`/listing/${motorolaListing.id}`);
    const reportButton = buyer.page.getByRole("button", { name: "Report this listing" });
    await check(reportButton).toBeVisible();
    await reportButton.focus();
    check(await reportButton.evaluate((button) => button === document.activeElement)).toBe(true);
    await reportButton.press("Enter");
    const reasonField = buyer.page.getByLabel("Reason", { exact: true });
    const reportContainerHtml = await reportButton.evaluate((button) =>
      (button.closest("div")?.parentElement?.innerHTML ?? "").slice(0, 800));
    console.info(`REPORT_FORM_DIAGNOSTICS=${JSON.stringify({
      forms: await buyer.page.locator("form").count(),
      reasonFields: await reasonField.count(),
      errors: buyer.errors.slice(-5),
      reportContainerHtml,
    })}`);
    await expect(
      reasonField,
      "Pressing Enter on the focused report control should reveal the report form with a Reason field.",
    ).toBeVisible();
    await reasonField.selectOption("incorrect_information");
    await buyer.page.getByLabel("Details (optional)", { exact: true }).fill(reportDetails);
    await buyer.page.getByRole("button", { name: "Submit report" }).click();
    await check(buyer.page.getByText("Report sent for review.", { exact: true })).toBeVisible();

    const reportEvidence = runLocalSql(databaseUrl, `
      select id::text, reporter_id::text, reason, details, status
      from public.reports
      where listing_id = ${sqlLiteral(motorolaListing.id)}
        and reporter_id = ${sqlLiteral(buyer.id)};
    `);
    const [reportId, reportReporter, reportReason, savedReportDetails, reportStatus] = reportEvidence.split("\t");
    if (!reportId) throw new Error("The browser-submitted report did not create a database row.");
    reportIds.push(reportId);
    check(reportReporter).toBe(buyer.id);
    check(reportReason).toBe("incorrect_information");
    check(savedReportDetails).toBe(reportDetails);
    check(reportStatus).toBe("open");

    await admin.page.reload();
    const reportCard = admin.page.locator("article").filter({ hasText: reportDetails });
    await check(reportCard).toBeVisible();
    await check(reportCard).toContainText("incorrect information");

    const buyerAdminResponse = await buyer.page.goto("/admin");
    check(buyerAdminResponse?.status()).toBe(404);
    await check(buyer.page.getByRole("heading", { name: "Trust and safety" })).toHaveCount(0);
    await check(buyer.page.getByRole("button", { name: "Approve listing" })).toHaveCount(0);

    const sellerApproveAttempt = await seller.page.request.post("/api/admin/actions", {
      data: { action: "approve_listing", target_id: motorolaListing.id, reason: "Self approval attempt" },
    });
    check(sellerApproveAttempt.status()).toBe(403);
    const sellerApproveBody = await sellerApproveAttempt.json() as { error?: { code?: string; message?: string } };
    check(sellerApproveBody.error?.code).toBe("FORBIDDEN");
    check(sellerApproveBody.error?.message).toBe("Administrator access is required.");
    const buyerBanAttempt = await buyer.page.request.post("/api/admin/actions", {
      data: { action: "ban_user", target_id: seller.id, reason: "Unauthorized ban attempt" },
    });
    check(buyerBanAttempt.status()).toBe(403);
    const outsiderResolveAttempt = await outsider.page.request.post("/api/admin/actions", {
      data: { action: "resolve_report", target_id: reportId, reason: "Unauthorized resolve attempt" },
    });
    check(outsiderResolveAttempt.status()).toBe(403);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.moderation_actions
      where actor_id in (${sqlLiteral(seller.id)}, ${sqlLiteral(buyer.id)}, ${sqlLiteral(outsider.id)});
    `)).toBe("0");
    check(runLocalSql(databaseUrl, `
      select status from public.reports where id = ${sqlLiteral(reportId)};
    `)).toBe("open");
    check(runLocalSql(databaseUrl, `
      select p.account_status, l.status
      from public.profiles p
      join public.listings l on l.seller_id = p.id
      where p.id = ${sqlLiteral(seller.id)} and l.id = ${sqlLiteral(motorolaListing.id)};
    `)).toBe("active\tactive");

    const buyerEditAttempt = await buyer.page.request.patch(`/api/listings/${samsungResult.listing.id}`, {
      data: { price_pkr: 1 },
    });
    check(buyerEditAttempt.status()).toBe(404);
    const outsiderRemoveAttempt = await outsider.page.request.delete(`/api/listings/${samsungResult.listing.id}`);
    check(outsiderRemoveAttempt.status()).toBe(404);
    check(runLocalSql(databaseUrl, `
      select status, price_pkr, city from public.listings
      where id = ${sqlLiteral(samsungResult.listing.id)};
    `)).toBe("active\t28000\tKarachi");

    const banAction = await admin.page.request.post("/api/admin/actions", {
      data: { action: "ban_user", target_id: buyer.id, reason: `Local ban ${randomUUID()}` },
    });
    check(banAction.status()).toBe(200);
    check(runLocalSql(databaseUrl, `
      select p.account_status, c.status
      from public.profiles p
      join public.conversations c on c.buyer_id = p.id
      where p.id = ${sqlLiteral(buyer.id)} and c.id = ${sqlLiteral(conversationId)};
    `)).toBe("suspended\tclosed");

    const bannedListingVisit = await buyer.page.goto(`/listing/${motorolaListing.id}`);
    check(bannedListingVisit?.status()).toBe(200);
    await buyer.page.getByRole("button", { name: "Message seller" }).click();
    await check(buyer.page.getByRole("alert").filter({ hasText: "This account cannot contact sellers." }))
      .toHaveText("This account cannot contact sellers.");
    await check(buyer.page).toHaveURL(new RegExp(`/listing/${motorolaListing.id}$`));
    const bannedContact = await buyer.page.request.post("/api/conversations", {
      data: { listing_id: motorolaListing.id },
    });
    check(bannedContact.status()).toBe(403);
    const bannedContactBody = await bannedContact.json() as { error?: { code?: string; message?: string } };
    check(bannedContactBody.error?.code).toBe("ACCOUNT_BLOCKED");
    check(bannedContactBody.error?.message).toBe("This account cannot contact sellers.");
    const bannedSend = await buyer.page.request.post(`/api/conversations/${conversationId}/messages`, {
      data: { body: "Ban check" },
    });
    check(bannedSend.status()).toBe(404);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.messages
      where conversation_id = ${sqlLiteral(conversationId)} and body = 'Ban check';
    `)).toBe("0");
    const bannedThread = await buyer.page.request.get(`/api/conversations/${conversationId}/messages`);
    check(bannedThread.status()).toBe(404);
    const bannedThreadBody = await bannedThread.json() as { error?: { code?: string } };
    check(bannedThreadBody.error?.code).toBe("NOT_FOUND");
    const bannedThreadPage = await buyer.page.goto(`/messages/${conversationId}`);
    check(bannedThreadPage?.status()).toBe(404);
    await check(buyer.page.getByText(buyerMessage, { exact: true })).toHaveCount(0);
    await buyer.page.goto("/messages");
    await check(buyer.page.getByRole("heading", { name: "No conversations yet" })).toBeVisible();

    const unbanAction = await admin.page.request.post("/api/admin/actions", {
      data: { action: "unban_user", target_id: buyer.id, reason: `Local unban ${randomUUID()}` },
    });
    check(unbanAction.status()).toBe(200);
    check(runLocalSql(databaseUrl, `
      select p.account_status, c.status
      from public.profiles p
      join public.conversations c on c.buyer_id = p.id
      where p.id = ${sqlLiteral(buyer.id)} and c.id = ${sqlLiteral(conversationId)};
    `)).toBe("active\tclosed");
    await buyer.page.goto(`/listing/${motorolaListing.id}`);
    const restoredContact = await buyer.page.request.post("/api/conversations", {
      data: { listing_id: motorolaListing.id },
    });
    check(restoredContact.status()).toBe(201);
    check((await restoredContact.json() as { conversation_id?: string }).conversation_id).toBe(conversationId);
    check(runLocalSql(databaseUrl, `
      select status from public.conversations where id = ${sqlLiteral(conversationId)};
    `)).toBe("open");
    const restoredThread = await buyer.page.goto(`/messages/${conversationId}`);
    check(restoredThread?.status()).toBe(200);
    await check(buyer.page.getByText(buyerMessage, { exact: true })).toBeVisible();

    await seller.page.goto("/seller/listings");
    const samsungOwnCard = seller.page.locator("article").filter({ hasText: samsungTitle });
    await check(samsungOwnCard).toHaveCount(1);
    await check(samsungOwnCard).toContainText("Status: active");
    await samsungOwnCard.getByRole("link", { name: "Edit" }).click();
    await check(seller.page).toHaveURL(new RegExp(`/sell/${samsungResult.listing.id}$`));
    await seller.page.getByLabel("Price (PKR)").fill("24000");
    await seller.page.getByLabel("City", { exact: true }).selectOption("Lahore");
    await seller.page.getByRole("button", { name: "Save changes" }).click();
    await check(seller.page).toHaveURL(/\/seller\/listings\?updated=1$/);
    await check(seller.page.getByText("Your listing was updated successfully.", { exact: true })).toBeVisible();
    await check(seller.page.locator("article").filter({ hasText: samsungTitle }))
      .toContainText("Status: pending review");
    check(runLocalSql(databaseUrl, `
      select price_pkr, city, status, title, seller_notes from public.listings
      where id = ${sqlLiteral(samsungResult.listing.id)};
    `)).toBe(`24000\tLahore\tpending_review\t${samsungTitle}\t${samsungNotes}`);

    await buyer.page.goto("/search?q=Samsung%20Galaxy%20S8");
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);
    await check(buyer.page.getByRole("heading", { name: "No active listings match these filters" })).toBeVisible();
    const editedListingVisit = await outsider.page.goto(`/listing/${samsungResult.listing.id}`);
    check(editedListingVisit?.status()).toBe(404);

    const motorolaRelatedVisit = await outsider.page.goto(`/listing/${motorolaListing.id}`);
    check(motorolaRelatedVisit?.status()).toBe(200);
    const relatedAfterEdit = outsider.page.getByRole("region", { name: "More from this seller" });
    await check(relatedAfterEdit.locator("article")).toHaveCount(1);
    await check(relatedAfterEdit.locator("article").filter({ hasText: oneplusTitle })).toHaveCount(1);
    await check(relatedAfterEdit.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);

    await admin.page.reload();
    const resubmittedSamsung = admin.page.locator("article").filter({ hasText: samsungTitle });
    await check(resubmittedSamsung).toHaveCount(1);
    await resubmittedSamsung.getByRole("button", { name: "Approve listing" })
      .locator("..")
      .getByLabel("Audit reason")
      .fill(`Local UI re-approval ${randomUUID()}`);
    await resubmittedSamsung.getByRole("button", { name: "Approve listing" }).click();
    await check(resubmittedSamsung).toHaveCount(0);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.moderation_actions
      where actor_id = ${sqlLiteral(admin.id)}
        and target_type = 'listing'
        and target_id = ${sqlLiteral(samsungResult.listing.id)}
        and action = 'approve_listing';
    `)).toBe("1");

    const filterForm = buyer.page.locator("form").filter({ has: buyer.page.getByLabel("Max PKR") });
    await buyer.page.goto("/search");
    await check(buyer.page.getByText("3 active listings", { exact: true })).toBeVisible();
    await filterForm.getByLabel("Brand", { exact: true }).selectOption("Motorola");
    await filterForm.getByRole("button", { name: "Search" }).click();
    await check(buyer.page).toHaveURL(/[?&]brand=Motorola(&|$)/);
    await check(buyer.page.getByText("1 active listing", { exact: true })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);
    await check(filterForm.getByLabel("Brand", { exact: true })).toHaveValue("Motorola");

    await buyer.page.getByRole("button", { name: "Save search alert" }).click();
    await check(buyer.page.getByText("Search saved. Notifications are not active yet.", { exact: true })).toBeVisible();
    const savedSearchId = runLocalSql(databaseUrl, `
      select id from public.saved_searches
      where user_id = ${sqlLiteral(buyer.id)}
      order by created_at desc
      limit 1;
    `);
    check(savedSearchId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    const outsiderSavedList = await outsider.page.request.get("/api/search/alerts");
    check(outsiderSavedList.status()).toBe(200);
    check((await outsiderSavedList.json() as { searches: unknown[] }).searches).toHaveLength(0);
    const outsiderSavedDelete = await outsider.page.request.delete(`/api/search/alerts/${savedSearchId}`);
    check(outsiderSavedDelete.status()).toBe(404);
    check(runLocalSql(databaseUrl, `
      select count(*) from public.saved_searches where id = ${sqlLiteral(savedSearchId)};
    `)).toBe("1");

    await buyer.page.goto("/searches");
    await check(buyer.page.getByRole("heading", { name: "Saved searches" })).toBeVisible();
    const savedMotorolaSearch = buyer.page.locator("li").filter({ hasText: "Motorola" });
    await check(savedMotorolaSearch).toHaveCount(1);
    const savedSearchHref = await savedMotorolaSearch.getByRole("link").first().getAttribute("href");
    check(savedSearchHref).toBe("/search?brand=Motorola");
    await savedMotorolaSearch.getByRole("link").first().click();
    await check(buyer.page).toHaveURL(/[?&]brand=Motorola(&|$)/);
    await check(buyer.page.getByText("1 active listing", { exact: true })).toBeVisible();

    await buyer.page.goto("/searches");
    const savedToDelete = buyer.page.locator("li").filter({ hasText: "Motorola" });
    await savedToDelete.getByRole("button", { name: "Delete" }).click();
    await savedToDelete.getByRole("button", { name: "Confirm delete" }).click();
    await check(buyer.page.getByRole("heading", { name: "No saved searches yet" })).toBeVisible();
    check(runLocalSql(databaseUrl, `
      select count(*) from public.saved_searches where user_id = ${sqlLiteral(buyer.id)};
    `)).toBe("0");

    await buyer.page.goto("/search");
    await filterForm.getByLabel("Max PKR").fill("100000");
    await filterForm.getByRole("button", { name: "Search" }).click();
    await check(buyer.page).toHaveURL(/[?&]max_price=100000(&|$)/);
    await check(buyer.page.getByText("1 active listing", { exact: true })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toHaveCount(0);
    await check(filterForm.getByLabel("Max PKR")).toHaveValue("100000");

    await buyer.page.goto("/search?city=Lahore");
    await check(filterForm.getByLabel("City", { exact: true })).toHaveValue("Lahore");
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toHaveCount(0);
    await buyer.page.goto("/search?city=Karachi");
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);
    await buyer.page.goto("/search?min_price=200000");
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);
    await buyer.page.goto("/search?q=Samsung&city=Lahore");
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toHaveCount(0);
    await buyer.page.goto("/search?q=OnePlus&city=Multan");
    await check(buyer.page.locator("article").filter({ hasText: oneplusTitle })).toBeVisible();
    await check(buyer.page.locator("article").filter({ hasText: motorolaTitle })).toHaveCount(0);
    await check(buyer.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);

    const cronUnauthorized = await outsider.page.request.get("/api/cron/expire-listings");
    check(cronUnauthorized.status()).toBe(401);
    const { error: backdateError } = await service.from("listings")
      .update({ expires_at: new Date(Date.now() - 60_000).toISOString() })
      .eq("id", oneplusResult.listing.id);
    check(backdateError).toBeNull();
    const cronRun = await outsider.page.request.get("/api/cron/expire-listings", {
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
    });
    check(cronRun.status()).toBe(200);
    const cronResult = await cronRun.json() as { status: string; expired: number };
    check(cronResult.status).toBe("ok");
    check(cronResult.expired).toBe(1);
    check(runLocalSql(databaseUrl, `
      select status from public.listings where id = ${sqlLiteral(oneplusResult.listing.id)};
    `)).toBe("expired");
    await outsider.page.goto("/search?q=OnePlus%20Nord%203");
    await check(outsider.page.locator("article").filter({ hasText: oneplusTitle })).toHaveCount(0);
    const expiredListingVisit = await outsider.page.goto(`/listing/${oneplusResult.listing.id}`);
    check(expiredListingVisit?.status()).toBe(404);

    await seller.page.goto("/seller/listings");
    const expiredOwnCard = seller.page.locator("article").filter({ hasText: oneplusTitle });
    await check(expiredOwnCard).toHaveCount(1);
    await check(expiredOwnCard).toContainText("Status: expired");
    await check(expiredOwnCard.getByRole("button", { name: "Remove" })).toHaveCount(0);
    await check(expiredOwnCard.getByRole("link", { name: "Edit" })).toHaveCount(0);
    const outsiderRelist = await outsider.page.request.post(`/api/listings/${oneplusResult.listing.id}/relist`);
    check(outsiderRelist.status()).toBe(404);
    const relistButton = expiredOwnCard.getByRole("button", { name: "Relist" });
    await check(relistButton).toHaveCount(1);
    await relistButton.click();
    await check(seller.page.getByText("Listing relisted for review.", { exact: true })).toBeVisible();
    const relistedCards = seller.page.locator("article").filter({ hasText: oneplusTitle });
    await check(relistedCards).toHaveCount(2);
    await check(relistedCards.filter({ hasText: "Status: pending review" })).toHaveCount(1);
    await check(relistedCards.filter({ hasText: "Status: expired" })).toHaveCount(1);
    const relistedRow = runLocalSql(databaseUrl, `
      select id || '|' || status || '|' || case when requires_manual_review then 'flagged' else 'clear' end || '|' || coalesce(images[1], '')
      from public.listings
      where seller_id = ${sqlLiteral(seller.id)}
        and brand = 'OnePlus' and model = 'Nord 3'
        and id <> ${sqlLiteral(oneplusResult.listing.id)}
      limit 1;
    `);
    const [relistedId, relistedState, relistedFlag, relistedImage] = relistedRow.split("|");
    check(relistedState).toBe("pending_review");
    check(relistedFlag).toBe("flagged");
    check(relistedId === oneplusResult.listing.id).toBe(false);
    check(relistedImage.startsWith(`${seller.id}/`)).toBe(true);
    check(relistedImage === oneplusFinalized.path).toBe(false);
    const copiedPhoto = await service.storage.from("listing-images").download(relistedImage);
    check(copiedPhoto.error).toBeNull();
    const sourcePhoto = await service.storage.from("listing-images").download(oneplusFinalized.path);
    check(sourcePhoto.error).toBeNull();
    await outsider.page.goto("/search?q=OnePlus%20Nord%203");
    await check(outsider.page.locator("article").filter({ hasText: oneplusTitle })).toHaveCount(0);
    await buyer.page.goto("/search");
    await check(buyer.page.getByText("2 active listings", { exact: true })).toBeVisible();

    const motorolaOwnCard = seller.page.locator("article").filter({ hasText: motorolaTitle });
    await check(motorolaOwnCard).toHaveCount(1);
    await check(motorolaOwnCard).toContainText("Status: active");
    await motorolaOwnCard.getByRole("button", { name: "Mark as sold" }).click();
    await check(motorolaOwnCard.getByText("Mark this listing as sold? It will no longer appear in search.")).toBeVisible();
    await motorolaOwnCard.getByRole("button", { name: "Confirm mark sold" }).click();
    await check(seller.page.getByText("Listing marked as sold.", { exact: true })).toBeVisible();
    await check(motorolaOwnCard).toContainText("Status: sold");
    await check(motorolaOwnCard.getByRole("link", { name: "Edit" })).toHaveCount(0);
    await check(motorolaOwnCard.getByRole("button", { name: "Remove" })).toHaveCount(0);
    check(runLocalSql(databaseUrl, `
      select status from public.listings where id = ${sqlLiteral(motorolaListing.id)};
    `)).toBe("sold");
    await outsider.page.goto("/search?q=Motorola%20Edge%202022");
    await check(outsider.page.locator("article").filter({ hasText: motorolaTitle })).toHaveCount(0);
    const soldListingVisit = await outsider.page.goto(`/listing/${motorolaListing.id}`);
    check(soldListingVisit?.status()).toBe(404);
    const sitemapAfterSale = await (await outsider.page.request.get(`${localAppUrl}/sitemap.xml`)).text();
    check(sitemapAfterSale).not.toContain(`/listing/${motorolaListing.id}`);
    check(sitemapAfterSale).toContain(`/listing/${samsungResult.listing.id}`);
    await buyer.page.goto("/search");
    await check(buyer.page.getByText("1 active listing", { exact: true })).toBeVisible();
    await buyer.page.goto(`/messages/${conversationId}`);
    await check(buyer.page.getByText("This conversation is closed because the listing is no longer active.", { exact: true })).toBeVisible();
    await check(buyer.page.getByRole("link", { name: "View listing" })).toHaveCount(0);
    await check(buyer.page.getByText("PKR 315,000", { exact: true })).toHaveCount(0);
    check(runLocalSql(databaseUrl, `
      select status from public.conversations where id = ${sqlLiteral(conversationId)};
    `)).toBe("closed");
    await check(buyer.page.locator("textarea")).toBeDisabled();
    await check(buyer.page.getByRole("button", { name: "Send message" })).toBeDisabled();
    const closedMessageCount = runLocalSql(databaseUrl, `
      select count(*) from public.messages where conversation_id = ${sqlLiteral(conversationId)};
    `);
    const closedSend = await buyer.page.request.post(`/api/conversations/${conversationId}/messages`, {
      data: { body: "Is it still available?" },
    });
    check(closedSend.status()).toBe(409);
    const closedSendBody = await closedSend.json() as { error?: { code?: string; message?: string } };
    check(closedSendBody.error?.code).toBe("CONVERSATION_CLOSED");
    check(closedSendBody.error?.message).toBe("This conversation is closed because the listing is no longer active.");
    check(runLocalSql(databaseUrl, `
      select count(*) from public.messages where conversation_id = ${sqlLiteral(conversationId)};
    `)).toBe(closedMessageCount);
    const soldListingContact = await buyer.page.request.post("/api/conversations", {
      data: { listing_id: motorolaListing.id },
    });
    check(soldListingContact.status()).toBe(400);
    const soldContactBody = await soldListingContact.json() as { error?: { code?: string } };
    check(soldContactBody.error?.code).toBe("CONVERSATION_FAILED");

    const samsungOnlyVisit = await outsider.page.goto(`/listing/${samsungResult.listing.id}`);
    check(samsungOnlyVisit?.status()).toBe(200);
    await check(outsider.page.getByRole("heading", { name: samsungTitle })).toBeVisible();
    await check(outsider.page.getByRole("region", { name: "More from this seller" })).toHaveCount(0);

    await seller.page.goto("/seller/listings");
    const removableOwnCard = seller.page.locator("article").filter({ hasText: samsungTitle });
    await check(removableOwnCard).toHaveCount(1);
    await removableOwnCard.getByRole("button", { name: "Remove" }).click();
    await check(removableOwnCard.getByText("Remove this listing? Buyer conversations stay available.")).toBeVisible();
    await removableOwnCard.getByRole("button", { name: "Cancel" }).click();
    await check(removableOwnCard.getByRole("button", { name: "Remove" })).toBeVisible();
    check(runLocalSql(databaseUrl, `
      select status from public.listings where id = ${sqlLiteral(samsungResult.listing.id)};
    `)).toBe("active");
    await removableOwnCard.getByRole("button", { name: "Remove" }).click();
    await removableOwnCard.getByRole("button", { name: "Confirm remove" }).click();
    await check(seller.page.getByText("Listing removed.", { exact: true })).toBeVisible();
    await check(removableOwnCard).toContainText("Status: removed");
    await check(removableOwnCard.getByRole("button", { name: "Remove" })).toHaveCount(0);
    check(runLocalSql(databaseUrl, `
      select status from public.listings where id = ${sqlLiteral(samsungResult.listing.id)};
    `)).toBe("removed");
    const removedListingVisit = await outsider.page.goto(`/listing/${samsungResult.listing.id}`);
    check(removedListingVisit?.status()).toBe(404);
    await outsider.page.goto("/search?q=Samsung%20Galaxy%20S8");
    await check(outsider.page.locator("article").filter({ hasText: samsungTitle })).toHaveCount(0);
    await outsider.page.goto("/search");
    await check(outsider.page.getByText("0 active listings", { exact: true })).toBeVisible();
    await check(outsider.page.getByRole("heading", { name: "No active listings yet" })).toBeVisible();
    const sitemapAfterRemoval = await (await outsider.page.request.get(`${localAppUrl}/sitemap.xml`)).text();
    check(sitemapAfterRemoval).not.toContain("/listing/");
    check(sitemapAfterRemoval).toContain(`<loc>${localAppUrl}/search</loc>`);
    await seller.page.reload();
    const removedOwnCard = seller.page.locator("article").filter({ hasText: samsungTitle });
    await check(removedOwnCard).toHaveCount(1);
    await check(removedOwnCard).toContainText("Status: removed");
    await check(removedOwnCard.getByRole("button", { name: "Remove" })).toHaveCount(0);
    await check(removedOwnCard.getByRole("link", { name: "Edit" })).toHaveCount(0);

    // The emailed link must finish sign-in in whatever browser opens it, with no
    // cookie from the browser that requested it. The account is created the way
    // an email sign-up is: with no display name, which the publish policy needs.
    const linkEmail = `e2e-journey-link-${randomUUID()}@example.test`;
    const { data: linkUser, error: linkUserError } = await service.auth.admin.createUser({
      email: linkEmail,
      email_confirm: false,
    });
    if (linkUserError || !linkUser.user) throw new Error("Could not create the local link-flow account.");
    userIds.push(linkUser.user.id);
    const linkContext = await browser.newContext();
    contexts.push(linkContext);
    const linkPage = await linkContext.newPage();
    const linkSend = await linkPage.request.post("/api/auth/email/send", { data: { email: linkEmail } });
    check(linkSend.status(), `Link send replied ${linkSend.status()}: ${await linkSend.text()}`).toBe(200);
    const linkAction = await waitForEmailActionLink(linkEmail);
    await linkPage.goto(linkAction.toString(), { waitUntil: "domcontentloaded" });
    await linkPage.waitForURL(/\/sell$/, { waitUntil: "domcontentloaded" });
    check(new URL(linkPage.url()).origin).toBe(localAppUrl);
    const linkSession = await linkPage.request.get("/api/auth/session");
    check(linkSession.status()).toBe(200);
    const linkSessionBody = await linkSession.json() as { signed_in?: boolean; email_verified?: boolean; display_name?: string | null };
    check(linkSessionBody.signed_in).toBe(true);
    check(linkSessionBody.email_verified).toBe(true);
    check(linkSessionBody.display_name ?? "").toBe("");

    await check(linkPage.getByLabel("Your seller name")).toBeVisible();
    const unnamedPublish = await linkPage.request.post("/api/listings", {
      data: {
        brand: "Lenovo",
        model: "ThinkPad T14",
        category: "Laptops",
        subcategory: "Laptop",
        variant: "",
        condition: "Good",
        price_pkr: 150000,
        city: "Karachi",
        area: "Clifton Block 5",
        pta_status: "Not applicable",
        imei_last_four: "",
        seller_notes: "",
        images: [`${linkUser.user.id}/${randomUUID()}.webp`],
      },
    });
    check(unnamedPublish.status()).toBe(400);
    check((await unnamedPublish.json() as { error?: { code?: string } }).error?.code).toBe("SELLER_NAME_REQUIRED");

    const linkSellerName = `Journey link ${randomUUID().slice(0, 8)}`;
    const nameSave = await linkPage.request.post("/api/profile/name", { data: { display_name: linkSellerName } });
    check(nameSave.status()).toBe(200);
    check((await nameSave.json() as { display_name?: string }).display_name).toBe(linkSellerName);
    const renamedSession = await (await linkPage.request.get("/api/auth/session")).json() as { display_name?: string | null };
    check(renamedSession.display_name).toBe(linkSellerName);
    const reloadedSession = linkPage.waitForResponse(
      (response) => response.url().endsWith("/api/auth/session") && response.request().method() === "GET",
    );
    await linkPage.reload();
    await reloadedSession;
    await check(linkPage.getByLabel("Your seller name")).toHaveCount(0);
  } finally {
    const listingRows = userIds.length ? await listOwnListings(userIds[0]) : [];
    const listingIds = [...new Set([...fixtureListingIds, ...listingRows.map(({ id }) => id)])];
    for (const row of listingRows) {
      storageObjects.push(...(row.images ?? []).map((path) => ({ bucket: "listing-images" as const, path })));
    }
    const uniqueObjects = [...new Map(storageObjects.map((item) => [`${item.bucket}:${item.path}`, item])).values()];
    const { data: conversations, error: conversationsError } = listingIds.length
      ? await service.from("conversations").select("id").in("listing_id", listingIds)
      : { data: [], error: null };
    if (conversationsError) cleanupFailures.push(`conversation cleanup discovery failed: ${conversationsError.message}`);
    const allConversationIds = [...new Set([...conversationIds, ...(conversations ?? []).map(({ id }) => id)])];
    const { data: reports, error: reportsError } = listingIds.length
      ? await service.from("reports").select("id").in("listing_id", listingIds)
      : { data: [], error: null };
    if (reportsError) cleanupFailures.push(`report cleanup discovery failed: ${reportsError.message}`);
    const allReportIds = [...new Set([...reportIds, ...(reports ?? []).map(({ id }) => id)])];
    const ids = sqlUuidArray(userIds);
    const listings = sqlUuidArray(listingIds);
    const chats = sqlUuidArray(allConversationIds);
    const reportArray = sqlUuidArray(allReportIds);
    const paths = sqlTextArray(uniqueObjects.map(({ path }) => path));

    const removeRows = async (label: string, operation: PromiseLike<{ error: { message: string } | null }>) => {
      try {
        const { error } = await operation;
        if (error) cleanupFailures.push(`${label}: ${error.message}`);
      } catch (error) {
        cleanupFailures.push(`${label}: ${error instanceof Error ? error.message : "unknown failure"}`);
      }
    };
    try {
      runLocalSql(databaseUrl, `
        begin;
        alter table public.moderation_actions disable trigger moderation_actions_append_only;
        delete from public.moderation_actions
        where actor_id = any(${ids})
          or target_id = any(${listings})
          or target_id = any(${ids})
          or target_id = any(${reportArray});
        delete from public.listing_image_fingerprints
        where owner_id = any(${ids}) or storage_path = any(${paths});
        alter table public.moderation_actions enable trigger moderation_actions_append_only;
        commit;
      `);
      check(runLocalSql(databaseUrl, `
        select tgenabled from pg_trigger where tgname = 'moderation_actions_append_only';
      `)).toBe("O");
    } catch (error) {
      cleanupFailures.push(`restricted fixture rows: ${error instanceof Error ? error.message : "unknown failure"}`);
    }
    if (allConversationIds.length) {
      await removeRows("messages", service.from("messages").delete().in("conversation_id", allConversationIds));
      await removeRows("conversations", service.from("conversations").delete().in("id", allConversationIds));
    }
    if (listingIds.length) {
      await removeRows("reports", service.from("reports").delete().in("listing_id", listingIds));
      if (allReportIds.length) {
        await removeRows("report rows", service.from("reports").delete().in("id", allReportIds));
      }
      await removeRows("listing events", service.from("listing_events").delete().in("listing_id", listingIds));
      await removeRows("listings", service.from("listings").delete().in("id", listingIds));
    }
    if (userIds.length) {
      await removeRows("admin grants", service.from("admin_users").delete().in("user_id", userIds));
    }
    for (const bucket of ["listing-uploads", "listing-images"] as const) {
      const paths = [...new Set(uniqueObjects.filter((object) => object.bucket === bucket).map(({ path }) => path))];
      if (paths.length) {
        const { error } = await service.storage.from(bucket).remove(paths);
        if (error) cleanupFailures.push(`${bucket} storage cleanup: ${error.message}`);
      }
    }
    for (const id of userIds) {
      const { error } = await service.auth.admin.deleteUser(id);
      if (error) cleanupFailures.push(`auth user cleanup: ${error.message}`);
    }
    for (const context of contexts) await context.close();
    await rm(tempDirectory, { recursive: true, force: true });

    try {
      const residue = runLocalSql(databaseUrl, `
        select 'auth.users', count(*) from auth.users where id = any(${ids})
        union all select 'profiles', count(*) from public.profiles where id = any(${ids})
        union all select 'seller_profiles', count(*) from public.seller_profiles where user_id = any(${ids})
        union all select 'admin_users', count(*) from public.admin_users where user_id = any(${ids})
        union all select 'listings', count(*) from public.listings where id = any(${listings})
        union all select 'conversations', count(*) from public.conversations where id = any(${chats})
        union all select 'messages', count(*) from public.messages where conversation_id = any(${chats})
        union all select 'reports', count(*) from public.reports
          where id = any(${reportArray}) or listing_id = any(${listings}) or reporter_id = any(${ids})
        union all select 'moderation_actions', count(*) from public.moderation_actions
          where actor_id = any(${ids}) or target_id = any(${listings}) or target_id = any(${ids}) or target_id = any(${reportArray})
        union all select 'listing_events', count(*) from public.listing_events where listing_id = any(${listings})
        union all select 'listing_image_fingerprints', count(*) from public.listing_image_fingerprints
          where owner_id = any(${ids}) or storage_path = any(${paths})
        union all select 'storage.objects', count(*) from storage.objects
          where bucket_id in ('listing-uploads', 'listing-images') and name = any(${paths});
      `);
      const counts = residue.split(/\r?\n/).map((line) => line.split("\t"));
      check(counts).toHaveLength(12);
      for (const [table, count] of counts) check(`${table}:${count}`).toMatch(/:0$/);
    } catch (error) {
      cleanupFailures.push(`zero-residue verification failed: ${error instanceof Error ? error.message : "unknown failure"}`);
    }
    if (cleanupFailures.length) throw new Error(`Local journey teardown failed: ${cleanupFailures.join("; ")}`);
    console.info(`LOCAL_JOURNEY_ASSERTIONS=${assertionCount}`);
  }
});
}
