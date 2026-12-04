import { z } from "zod";
import { ApiError, ok, parseBody, rateLimitIp, withApi } from "../../../../../lib/server/http";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const messageSchema = z.object({ body: z.string().trim().min(1).max(2000) }).strict();

export const GET = withApi(async (_request, context) => {
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Messages are unavailable until Supabase is configured.");
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to view messages.");
  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (conversationError) throw new ApiError(502, "CONVERSATION_UNAVAILABLE", "Could not load this conversation.");
  if (!conversation) throw new ApiError(404, "NOT_FOUND", "Conversation not found.");
  const { data, error } = await supabase
    .from("messages")
    .select("id,sender_id,body,created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) throw new ApiError(502, "MESSAGES_UNAVAILABLE", "Could not load messages.");
  return ok({ messages: data ?? [] });
});

export const POST = withApi(async (request, context) => {
  rateLimitIp(request, "message", 60, 60_000);
  if (!hasSupabaseConfig()) throw new ApiError(503, "MARKETPLACE_NOT_CONFIGURED", "Messages are unavailable until Supabase is configured.");
  const { id } = await context.params;
  const input = await parseBody(messageSchema, request);
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to send a message.");
  const { data, error } = await supabase.rpc("send_marketplace_message", {
    p_conversation_id: id,
    p_body: input.body,
  });
  if (error) throw new ApiError(400, "MESSAGE_FAILED", "Message could not be sent. Check the conversation and avoid sharing contact or identity numbers.");
  return ok({ message_id: data }, { status: 201 });
});
