import { ApiError } from "../server/http";
import { createSupabaseServerClient } from "./server";

export function isMissingSessionError(error: unknown): boolean {
  return error instanceof Error && error.name === "AuthSessionMissingError";
}

export async function requireVerifiedUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (!user.email_confirmed_at) {
    throw new ApiError(403, "EMAIL_NOT_VERIFIED", "Confirm your email address before publishing listings.");
  }
  const [profileResult, sellerProfileResult] = await Promise.all([
    supabase.from("profiles").select("account_status").eq("id", user.id).maybeSingle(),
    supabase.from("seller_profiles").select("status").eq("user_id", user.id).maybeSingle(),
  ]);
  if (profileResult.error) throw new ApiError(502, "ACCOUNT_STATUS_UNAVAILABLE", "Could not verify account access.");
  const profile = profileResult.data;
  if (!profile || profile.account_status !== "active") {
    throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account cannot publish or manage listing images.");
  }
  if (sellerProfileResult.error) throw new ApiError(502, "SELLER_STATUS_UNAVAILABLE", "Could not verify seller access.");
  if (sellerProfileResult.data?.status === "suspended") {
    throw new ApiError(403, "ACCOUNT_SUSPENDED", "This account cannot publish or manage listing images.");
  }
  return { supabase, user };
}
