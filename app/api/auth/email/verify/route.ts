import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, withApi } from "../../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const verifySchema = z.object({
  email: z.string().trim().email().max(254),
  token: z.string().trim().regex(/^\d{6}$/),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "email-code-verify", 10, 15 * 60_000);
  const input = await parseBody(verifySchema, request);
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Email sign-in is not configured.");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: input.email,
    token: input.token,
    type: "email",
  });
  if (error || !data.user) {
    throw new ApiError(400, "INVALID_CODE", "That code is not valid or has expired. Request a new one.");
  }
  return ok({ signed_in: true, email_verified: Boolean(data.user.email_confirmed_at) });
});
