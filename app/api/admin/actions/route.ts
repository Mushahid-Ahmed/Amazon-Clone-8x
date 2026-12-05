import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const actionSchema = z.object({
  action: z.enum([
    "approve_listing", "reject_listing", "verify_seller", "suspend_seller",
    "restore_seller", "ban_user", "unban_user", "resolve_report", "dismiss_report",
  ]),
  target_id: z.string().uuid(),
  reason: z.string().trim().min(1).max(500),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "admin-action", 60, 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Moderation is unavailable until Supabase is configured.");
  const input = await parseBody(actionSchema, request);
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in as an administrator.");
  await rateLimitUser(user.id, "admin-action", 60, 60_000);
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_marketplace_admin");
  if (adminError) throw new ApiError(502, "ADMIN_CHECK_FAILED", "Could not verify administrator access.");
  if (!isAdmin) throw new ApiError(403, "FORBIDDEN", "Administrator access is required.");
  const { data, error } = await supabase.rpc("admin_apply_action", {
    p_action: input.action,
    p_target_id: input.target_id,
    p_reason: input.reason,
  });
  if (error) throw new ApiError(400, "MODERATION_FAILED", "The moderation action could not be completed.");
  return ok({ action: data });
});
