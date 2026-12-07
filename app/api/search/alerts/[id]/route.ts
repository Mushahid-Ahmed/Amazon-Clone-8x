import { ApiError, ok, rateLimitUser, withApi } from "../../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DELETE = withApi(async (_request, context) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Saved searches are unavailable until Supabase is configured.");
  const { id } = await context.params;
  if (!uuidPattern.test(id)) throw new ApiError(404, "NOT_FOUND", "Saved search not found.");
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to delete a saved search.");
  await rateLimitUser(user.id, "search-alert-delete", 60, 60 * 60_000);
  const { data, error } = await supabase
    .from("saved_searches")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw new ApiError(400, "SEARCH_ALERT_DELETE_FAILED", "Could not delete this saved search.");
  if (!data) throw new ApiError(404, "NOT_FOUND", "Saved search not found.");
  return ok({ deleted: true });
});
