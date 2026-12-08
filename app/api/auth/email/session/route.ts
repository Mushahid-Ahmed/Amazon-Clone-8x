import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, withApi } from "../../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sessionSchema = z.object({
  access_token: z.string().min(20).max(4096),
  refresh_token: z.string().min(10).max(4096),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "email-link-session", 20, 15 * 60_000);
  const input = await parseBody(sessionSchema, request);
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Email sign-in is not configured.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.setSession({
    access_token: input.access_token,
    refresh_token: input.refresh_token,
  });
  if (error || !data.user) {
    throw new ApiError(400, "LINK_INVALID", "That sign-in link is invalid or has expired. Request a new one.");
  }
  return ok({ signed_in: true, email_verified: Boolean(data.user.email_confirmed_at) });
});
