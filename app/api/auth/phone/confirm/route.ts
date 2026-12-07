import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../../../lib/server/http";
import { isMissingSessionError } from "../../../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const confirmSchema = z.object({
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
  token: z.string().regex(/^\d{4,10}$/),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "phone-confirm", 10, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Phone verification is not configured.");
  const input = await parseBody(confirmSchema, request);
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isMissingSessionError(error)) throw new ApiError(502, "AUTH_CHECK_FAILED", "Could not check the current session.");
  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to verify a phone.");
  await rateLimitUser(user.id, "phone-confirm", 8, 10 * 60_000);
  const { data, error: verifyError } = await supabase.auth.verifyOtp({
    phone: input.phone,
    token: input.token,
    type: "phone_change",
  });
  if (verifyError || !data.user) {
    throw new ApiError(400, "PHONE_CODE_INVALID", "The code could not be verified. Check it or request another code.");
  }
  return ok({ verified: true });
});
