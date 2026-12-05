"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SearchOverrides } from "../../lib/structured-search";

type Props = { query: string; filters: SearchOverrides };
type AuthState = "checking" | "signed-in" | "signed-out" | "error";

export default function SaveSearchButton({ query, filters }: Props) {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const [authState, setAuthState] = useState<AuthState>(configured ? "checking" : "error");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(configured ? "" : "Sign-in is unavailable until marketplace setup is complete.");

  useEffect(() => {
    let active = true;
    void fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not check your sign-in state.");
        return await response.json() as { signed_in: boolean };
      })
      .then(({ signed_in: isSignedIn }) => {
        if (active) setAuthState(isSignedIn ? "signed-in" : "signed-out");
      })
      .catch(() => {
        if (!active) return;
        setAuthState("error");
        setMessage("Could not check your sign-in state. Refresh and try again.");
      });

    return () => { active = false; };
  }, []);

  async function saveSearch() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/search/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, filters }),
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Could not save this search.");
      setMessage("Search saved. Notifications are not active yet.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save this search.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5">
      {authState === "signed-out" ? (
        <Link href="/auth" className="inline-flex rounded-full border border-border px-4 py-2 text-sm font-semibold text-accent-secondary">
          Sign in to save this search
        </Link>
      ) : authState === "signed-in" ? (
        <button type="button" onClick={saveSearch} disabled={busy} className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-accent-secondary disabled:opacity-60">
          {busy ? "Saving…" : "Save search alert"}
        </button>
      ) : null}
      {message && <p role="status" className="mt-3 text-sm text-text-secondary">{message}</p>}
    </div>
  );
}
