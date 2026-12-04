import { ApiError } from "../server/http";
import { createSupabaseServerClient } from "./server";

export async function requireVerifiedPhoneUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (!user.phone || !user.phone_confirmed_at) {
    throw new ApiError(403, "PHONE_NOT_VERIFIED", "Verify your phone with a one-time code before publishing.");
  }
  return { supabase, user };
}
