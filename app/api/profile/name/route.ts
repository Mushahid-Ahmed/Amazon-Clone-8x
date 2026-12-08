import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitUser, withApi } from "../../../../lib/server/http";
import { requireVerifiedUser } from "../../../../lib/supabase/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const nameSchema = z.object({
  display_name: z.string().trim().min(2).max(80),
}).strict();

export const POST = withApi(async (request) => {
  const input = await parseBody(nameSchema, request);
  const { supabase, user } = await requireVerifiedUser();
  await rateLimitUser(user.id, "profile-name", 10, 60 * 60_000);
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: input.display_name })
    .eq("id", user.id)
    .select("display_name")
    .single();
  if (error || !data) {
    throw new ApiError(502, "PROFILE_NAME_SAVE_FAILED", "Could not save your seller name. Try again.");
  }
  return ok({ display_name: data.display_name });
});
