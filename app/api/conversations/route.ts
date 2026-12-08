import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, rateLimitUser, withApi } from "../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({ listing_id: z.string().uuid() }).strict();

export const GET = withApi(async () => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Messages are unavailable until Supabase is configured.");
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to view your messages.");
  const { data, error } = await supabase
    .from("conversations")
    .select("id,listing_title,listing_city,status,updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) throw new ApiError(502, "CONVERSATIONS_UNAVAILABLE", "Could not load your conversations.");
  return ok({ conversations: data ?? [] });
});

export const POST = withApi(async (request) => {
  await rateLimitIp(request, "conversation", 30, 60 * 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Messages are unavailable until Supabase is configured.");
  const input = await parseBody(createSchema, request);
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to contact a seller.");
  if (!user.email_confirmed_at) throw new ApiError(403, "EMAIL_NOT_VERIFIED", "Confirm your email address before contacting sellers.");
  await rateLimitUser(user.id, "conversation", 20, 60 * 60_000);
  const { data, error } = await supabase.rpc("open_listing_conversation", { p_listing_id: input.listing_id });
  if (error) {
    if (error.message.includes("cannot contact sellers")) {
      throw new ApiError(403, "ACCOUNT_BLOCKED", "This account cannot contact sellers.");
    }
    throw new ApiError(400, "CONVERSATION_FAILED", "Could not start a conversation. The listing may no longer be active.");
  }
  return ok({ conversation_id: data }, { status: 201 });
});
