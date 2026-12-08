"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ContactSellerButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);

  async function contactSeller() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNeedsSignIn(false);
    setNeedsEmail(false);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_id: listingId }),
      });
      const result = await response.json() as { conversation_id?: string; error?: { code?: string; message?: string } };
      if (!response.ok) {
        if (result.error?.code === "UNAUTHENTICATED") setNeedsSignIn(true);
        if (result.error?.code === "EMAIL_NOT_VERIFIED") setNeedsEmail(true);
        throw new Error(result.error?.message ?? "Could not contact this seller.");
      }
      if (!result.conversation_id) throw new Error("The conversation could not be opened.");
      router.push(`/messages/${result.conversation_id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not contact this seller.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={contactSeller} disabled={busy} className="w-full rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? "Opening chat…" : "Message seller"}
      </button>
      <p className="mt-2 text-xs text-text-secondary">Keep contact details and identity numbers out of chat. Meet safely and inspect the device before paying.</p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {needsSignIn && <Link href="/auth" className="mt-2 inline-block text-sm text-accent-secondary underline">Sign in to contact the seller</Link>}
      {needsEmail && <Link href="/auth" className="mt-2 inline-block text-sm text-accent-secondary underline">Resend the confirmation link</Link>}    </div>
  );
}
