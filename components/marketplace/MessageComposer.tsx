"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

export default function MessageComposer({ conversationId, disabled }: { conversationId: string; disabled: boolean }) {
  const router = useRouter();
  const hintId = useId();
  const errorId = useId();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || disabled) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Could not send this message.");
      setBody("");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send this message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3 border-t border-border pt-5">
      <label className="block text-sm font-medium">Message
        <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={2000} required disabled={disabled || busy} rows={3} aria-invalid={error ? true : undefined} aria-describedby={error ? `${hintId} ${errorId}` : hintId} className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-3" />
      </label>
      <p id={hintId} className="text-xs text-text-secondary">Phone numbers, email addresses and identity numbers are blocked.</p>
      {error && <p id={errorId} role="alert" className="text-sm text-danger">{error}</p>}
      <button type="submit" disabled={disabled || busy || !body.trim()} className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Sending…" : "Send message"}
      </button>
      {disabled && <p className="text-sm text-text-secondary">This conversation is closed because the listing is no longer active.</p>}
    </form>
  );
}
