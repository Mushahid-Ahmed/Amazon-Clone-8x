import { createHash } from "node:crypto";
import { z } from "zod";
import { ApiError, ok, parseBody, rateLimit, rateLimitIp, withApi } from "../../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sendSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  display_name: z.string().trim().min(2).max(80),
  captcha_token: z.string().min(1).max(4096).optional(),
}).strict();

async function verifyCaptcha(token: string | undefined, request: Request): Promise<void> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret && process.env.NODE_ENV === "development") return;
  if (!secret || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || !token) {
    throw new ApiError(503, "OTP_VERIFICATION_UNAVAILABLE", "Phone verification is temporarily unavailable.");
  }
  const form = new URLSearchParams({ secret, response: token });
  const remoteIp = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (remoteIp) form.set("remoteip", remoteIp);

  let response: Response;
  try {
    response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    throw new ApiError(503, "CAPTCHA_UNAVAILABLE", "Phone verification is temporarily unavailable.");
  }
  if (!response.ok) throw new ApiError(503, "CAPTCHA_UNAVAILABLE", "Phone verification is temporarily unavailable.");
  const result = z.object({ success: z.boolean() }).safeParse(await response.json());
  if (!result.success || !result.data.success) {
    throw new ApiError(400, "CAPTCHA_FAILED", "Could not complete verification.");
  }
}

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "otp-send", 3, 10 * 60_000);
  const input = await parseBody(sendSchema, request);
  const phoneKey = createHash("sha256").update(input.phone).digest("hex");
  await rateLimit(`otp-phone:${phoneKey}`, 3, 10 * 60_000);
  await verifyCaptcha(input.captcha_token, request);
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Phone verification is not configured.");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    phone: input.phone,
    options: { shouldCreateUser: true, data: { display_name: input.display_name } },
  });
  if (error) {
    return ok({ message: "If this number can receive a verification code, one has been sent." });
  }
  return ok({ message: "If this number can receive a verification code, one has been sent." });
});
