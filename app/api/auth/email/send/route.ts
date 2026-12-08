import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { ApiError, ok, parseBody, rateLimit, rateLimitIp, withApi } from "../../../../../lib/server/http";
import { hasSupabaseConfig, isLocalTestTarget } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const emailSchema = z.object({
  email: z.string().trim().email().max(254),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "email-link-send", 5, 15 * 60_000);
  const input = await parseBody(emailSchema, request);
  const emailKey = createHash("sha256").update(input.email.toLowerCase()).digest("hex");
  await rateLimit(`email-link:${emailKey}`, 3, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Email sign-in is not configured.");
  if (!process.env.NEXT_PUBLIC_SITE_URL) {
    throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Email sign-in is not configured.");
  }
  let siteUrl: URL;
  try {
    siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL);
  } catch {
    throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Email sign-in is not configured.");
  }
  if (process.env.NODE_ENV === "production" && siteUrl.protocol !== "https:" && !isLocalTestTarget()) {
    throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Email sign-in is not configured.");
  }
  const redirect = new URL("/auth/link", siteUrl.origin);
  redirect.searchParams.set("next", "/sell");

  // Implicit flow keeps the emailed link usable in whichever browser opens it;
  // PKCE breaks when Gmail opens the link in a different browser than the one
  // that requested it.
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: {
      flowType: "implicit",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const { error } = await supabase.auth.signInWithOtp({
    email: input.email,
    options: { emailRedirectTo: redirect.toString() },
  });
  if (error?.status === 429) {
    throw new ApiError(429, "EMAIL_RATE_LIMITED", "Too many sign-in emails were requested. Wait a few minutes and try again.");
  }
  return ok({ message: "If this address can receive a sign-in link, one has been sent.", code_delivery: codeDeliveryEnabled() });
});

function codeDeliveryEnabled(): boolean {
  return process.env.EMAIL_CODE_DELIVERY !== "off";
}
