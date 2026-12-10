import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isMissingSessionError } from "../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const metadata: Metadata = { title: "Messages", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  if (!hasSupabaseConfig()) {
    return <section className="mx-auto max-w-4xl px-6 py-16"><h1 className="text-2xl font-bold">Messages unavailable</h1><p className="mt-2 text-sm text-text-secondary">Configure Supabase to use seller messaging.</p></section>;
  }
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && !isMissingSessionError(authError)) throw new Error(`Could not check your session: ${authError.message}`);
  if (!user) redirect("/auth");
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id,listing_title,listing_city,status,updated_at,buyer_id,seller_id")
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load messages: ${error.message}`);
  const latestMessages = new Map<string, { body: string; sender_id: string }>();
  if (conversations.length > 0) {
    const { data: messages, error: messagesError } = await supabase
      .from("messages")
      .select("conversation_id,sender_id,body,created_at")
      .in("conversation_id", conversations.map((conversation) => conversation.id))
      .order("created_at", { ascending: false });
    if (messagesError) throw new Error(`Could not load message previews: ${messagesError.message}`);
    for (const message of messages ?? []) {
      if (!latestMessages.has(message.conversation_id)) {
        latestMessages.set(message.conversation_id, message);
      }
    }
  }

  return (
    <section className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Messages</h1>
      <p className="mt-2 text-sm text-text-secondary">Conversations are limited to their buyer and seller. Contact details are blocked.</p>
      {conversations.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <h2 className="font-semibold">No conversations yet</h2>
          <p className="mt-2 text-sm text-text-secondary">Use “Message seller” on an active listing to start a conversation.</p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-border rounded-2xl border border-border">
          {conversations.map((conversation) => {
            const lastMessage = latestMessages.get(conversation.id);
            const preview = lastMessage
              ? `${lastMessage.sender_id === user.id ? "You" : conversation.buyer_id === user.id ? "Seller" : "Buyer"}: ${lastMessage.body}`
              : "No messages yet";
            return (
              <li key={conversation.id}>
                <Link href={`/messages/${conversation.id}`} className="flex items-center justify-between gap-4 p-5 hover:bg-surface">
                  <span className="min-w-0">
                    <span className="block font-semibold">{conversation.listing_title}</span>
                    <span className="mt-1 block text-sm text-text-secondary">{conversation.listing_city} · {conversation.status}</span>
                    <span className="mt-1 block truncate text-sm text-text-secondary">{preview}</span>
                  </span>
                  <span className="text-xs text-text-muted">{new Date(conversation.updated_at).toLocaleDateString("en-PK")}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
