import { ApiError, ok, withApi } from "../../../../lib/server/http";
import { isMissingSessionError } from "../../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApi(async () => {
  if (!hasSupabaseConfig()) return ok({ signed_in: false, is_admin: false, phone_verified: false });
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isMissingSessionError(error)) throw new ApiError(502, "AUTH_CHECK_FAILED", "Could not check the current session.");
  if (!user) return ok({ signed_in: false, is_admin: false, phone_verified: false });
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_marketplace_admin");
  if (adminError) throw new ApiError(502, "ADMIN_CHECK_FAILED", "Could not check administrator access.");
  return ok({ signed_in: true, is_admin: isAdmin === true, phone_verified: Boolean(user.phone_confirmed_at) });
});
