"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type AdminAction =
  | "approve_listing"
  | "reject_listing"
  | "verify_seller"
  | "suspend_seller"
  | "restore_seller"
  | "ban_user"
  | "unban_user"
  | "resolve_report"
  | "dismiss_report";

export default function ModerationActionButton({
  action,
  targetId,
  label,
}: {
  action: AdminAction;
  targetId: string;
  label: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  async function submit() {
    if (busy || !reason.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, target_id: targetId, reason }),
      });
      const result = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "The moderation action failed.");
      setComplete(true);
      router.refresh();
    } catch (reasonValue) {
      setError(reasonValue instanceof Error ? reasonValue.message : "The moderation action failed.");
    } finally {
      setBusy(false);
    }
  }

  if (complete) return <span role="status" className="text-sm text-text-secondary">Action recorded.</span>;

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-40 flex-1 text-xs font-medium">Audit reason
        <input value={reason} onChange={(event) => setReason(event.target.value)} required maxLength={500} className="mt-1 w-full rounded-lg border border-border px-3 py-2" />
      </label>
      <button type="button" onClick={submit} disabled={busy || !reason.trim()} className="rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50">
        {busy ? "Saving…" : label}
      </button>
      {error && <p role="alert" className="basis-full text-sm text-danger">{error}</p>}
    </div>
  );
}
