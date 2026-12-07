import { ApiError } from "../server/http";
import { createSupabaseServerClient } from "./server";

export function isMissingSessionError(error: unknown): boolean {
  return error instanceof Error && error.name === "AuthSessionMissingError";
}

export async function requireVerifiedPhoneUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (!user.phone || !user.phone_confirmed_at) {
    throw new ApiError(403, "PHONE_NOT_VERIFIED", "Verify your phone with a one-time code before publishing.");
  }
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("account_status")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new ApiError(502, "ACCOUNT_STATUS_UNAVAILABLE", "Could not verify account access.");
  if (!profile || profile.account_status !== "active") {
    throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account cannot publish or manage listing images.");
  }
  const { data: sellerProfile, error: sellerProfileError } = await supabase
    .from("seller_profiles")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (sellerProfileError) throw new ApiError(502, "SELLER_STATUS_UNAVAILABLE", "Could not verify seller access.");
  if (sellerProfile?.status === "suspended") {
    throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account cannot publish or manage listing images.");
  }
  return { supabase, user };
}
