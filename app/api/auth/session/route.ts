import { ApiError, ok, withApi } from "../../../../lib/server/http";
import { isMissingSessionError } from "../../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApi(async () => {
  if (!hasSupabaseConfig()) return ok({ signed_in: false, is_admin: false, email_verified: false, display_name: null });
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error && !isMissingSessionError(error)) throw new ApiError(502, "AUTH_CHECK_FAILED", "Could not check the current session.");
  if (!user) return ok({ signed_in: false, is_admin: false, email_verified: false, display_name: null });
  const [adminResult, profileResult] = await Promise.all([
    supabase.rpc("is_marketplace_admin"),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  if (adminResult.error) throw new ApiError(502, "ADMIN_CHECK_FAILED", "Could not check administrator access.");
  if (profileResult.error) throw new ApiError(502, "PROFILE_CHECK_FAILED", "Could not check your seller profile.");
  const isAdmin = adminResult.data;
  const profile = profileResult.data;
  return ok({
    signed_in: true,
    is_admin: isAdmin === true,
    email_verified: Boolean(user.email_confirmed_at),
    display_name: profile?.display_name ?? null,
  });
});
