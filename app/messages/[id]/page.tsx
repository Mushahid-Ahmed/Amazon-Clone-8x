import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import ConversationRefresh from "../../../components/marketplace/ConversationRefresh";
import MessageComposer from "../../../components/marketplace/MessageComposer";
import { formatPkr, getListingImageUrl } from "../../../lib/marketplace";
import { getActiveListing } from "../../../lib/marketplace-server";
import { isMissingSessionError } from "../../../lib/supabase/auth";
import { createSupabaseServerClient, hasSupabaseConfig } from "../../../lib/supabase/server";

export const metadata: Metadata = { title: "Conversation", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ConversationPage({ params }: Props) {
  if (!hasSupabaseConfig()) notFound();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && !isMissingSessionError(authError)) throw new Error(`Could not check your session: ${authError.message}`);
  if (!user) redirect("/auth");

  const [conversationResult, messagesResult] = await Promise.all([
    supabase
      .from("conversations")
      .select("id,listing_id,listing_title,listing_city,status,buyer_id,seller_id")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("messages")
      .select("id,sender_id,body,created_at")
      .eq("conversation_id", id)
      // Newest first so a long thread keeps its latest messages; reversed for display.
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  const { data: conversation, error: conversationError } = conversationResult;
  if (conversationError) throw new Error(`Could not load this conversation: ${conversationError.message}`);
  if (!conversation) notFound();
  if (messagesResult.error) throw new Error(`Could not load messages: ${messagesResult.error.message}`);
  const messages = (messagesResult.data ?? []).slice().reverse();
  const listing = await getActiveListing(conversation.listing_id);

  return (
    <section className="mx-auto max-w-3xl px-6 py-12">
      <Link href="/messages" className="text-sm text-accent-secondary underline">Back to messages</Link>
      <h1 className="mt-4 text-2xl font-bold">{conversation.listing_title}</h1>
      <p className="mt-1 text-sm text-text-secondary">{conversation.listing_city} · {conversation.status}</p>
      {listing && (
        <div className="mt-5 flex items-center gap-4 rounded-2xl border border-border p-4">
          <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
            {listing.images[0] ? (
              <Image src={getListingImageUrl(listing.images[0])} alt={`${listing.title} listing photo`} fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-text-muted">No photo</div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold">{formatPkr(listing.price_pkr)}</p>
            <p className="text-sm text-text-secondary">{listing.condition} · {listing.city}{listing.area ? `, ${listing.area}` : ""}</p>
            <Link href={`/listing/${listing.id}`} className="mt-1 inline-block text-sm text-accent-secondary underline">View listing</Link>
          </div>
        </div>
      )}
      <ol aria-label="Conversation messages" className="mt-8 space-y-3">
        {messages.map((message) => (
          <li key={message.id} className={`max-w-[85%] rounded-2xl px-4 py-3 ${message.sender_id === user.id ? "ml-auto bg-accent text-white" : "bg-surface text-text-primary"}`}>
            <p className="whitespace-pre-wrap break-words text-sm">{message.body}</p>
            <time className="mt-2 block text-right text-[11px] opacity-70" dateTime={message.created_at}>
              {new Date(message.created_at).toLocaleString("en-PK")}
            </time>
          </li>
        ))}
      </ol>
      {messages.length === 0 && <p className="mt-6 text-sm text-text-secondary">Start the conversation with a question about this listing.</p>}
      <MessageComposer conversationId={id} disabled={conversation.status !== "open"} />
      <ConversationRefresh />
    </section>
  );
}
