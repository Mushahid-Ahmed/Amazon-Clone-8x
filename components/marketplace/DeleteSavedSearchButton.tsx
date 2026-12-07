"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteSavedSearchButton({ id }: { id: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/search/alerts/${id}`, { method: "DELETE" });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Could not delete this saved search.");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete this saved search.");
      setBusy(false);
      setConfirming(false);
    }
  }

  if (!confirming) {
    return (
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setConfirming(true)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface">
          Delete
        </button>
        {error && <span role="alert" className="text-xs text-danger">{error}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm text-text-secondary">Delete this saved search?</span>
      <button type="button" disabled={busy} onClick={remove} className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Deleting…" : "Confirm delete"}
      </button>
      <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-surface">
        Cancel
      </button>
    </div>
  );
}
