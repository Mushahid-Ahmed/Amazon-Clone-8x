import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../../lib/server/http";
import { isMissingSessionError } from "../../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const startSchema = z.object({ phone: z.string().regex(/^\+[1-9]\d{7,14}$/) }).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "phone-start", 10, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Phone verification is not configured.");
  const input = await parseBody(startSchema, request);
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isMissingSessionError(error)) throw new ApiError(502, "AUTH_CHECK_FAILED", "Could not check the current session.");
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to verify a phone.");
  // The session and per-user limit guard this change; captcha covers the anonymous OTP routes.
  await rateLimitUser(user.id, "phone-start", 3, 10 * 60_000);
  const { error: updateError } = await supabase.auth.updateUser({ phone: input.phone });
  if (updateError) {
    throw new ApiError(400, "PHONE_START_FAILED", "Could not start phone verification. The number may already be in use.");
  }
  return ok({ message: "If this number can receive a verification code, one has been sent." });
});
