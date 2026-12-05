import { ApiError, ok, withApi } from "../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withApi(async () => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "AUTH_NOT_CONFIGURED", "Sign-out is unavailable.");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new ApiError(502, "SIGNOUT_FAILED", "Could not sign out.");
  return ok({ signed_out: true });
});
