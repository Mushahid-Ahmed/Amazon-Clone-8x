import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reportSchema = z.object({
  listing_id: z.string().uuid(),
  reason: z.enum(["suspected_scam", "incorrect_information", "prohibited_item", "counterfeit", "unsafe_contact", "other"]),
  details: z.string().trim().max(500).optional().default(""),
}).strict();

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "report", 20, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Reporting is unavailable until Supabase is configured.");
  const input = await parseBody(reportSchema, request);
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to report a listing.");
  await rateLimitUser(user.id, "report", 10, 24 * 60 * 60_000);

  const { data, error } = await supabase.rpc("submit_listing_report", {
    p_listing_id: input.listing_id,
    p_reason: input.reason,
    p_details: input.details,
  });
  if (error) throw new ApiError(400, "REPORT_FAILED", "The report could not be submitted. It may already exist or be over the current limit.");
  return ok({ submitted: true, id: data }, { status: 201 });
});
