"use client";

import { useState, type FormEvent } from "react";

export default function PhoneVerification({ initialPhone, verified }: { initialPhone: string; verified: boolean }) {
  const [phone, setPhone] = useState(initialPhone || "+92");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isVerified, setIsVerified] = useState(verified);

  if (isVerified) {
    return <p role="status" className="mt-4 text-sm font-medium text-accent-secondary">Your phone is verified. You can contact sellers and publish listings.</p>;
  }

  async function startVerification() {
    if (busy) return;
    if (!/^\+[1-9]\d{7,14}$/.test(phone.trim())) {
      setError("Enter a phone number in international format, for example +923001234567.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const result = await response.json() as { message?: string; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "Could not send a verification code.");
      setSent(true);
      setMessage(result.message ?? "If this number can receive a verification code, one has been sent.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send a verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmVerification() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/phone/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), token: code.trim() }),
      });
      const result = await response.json() as { verified?: boolean; error?: { message?: string } };
      if (!response.ok || !result.verified) throw new Error(result.error?.message ?? "The code could not be verified.");
      setIsVerified(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The code could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sent) void confirmVerification();
    else void startVerification();
  }

  const inputClass = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3";

  return (
    <form className="mt-5 space-y-4" onSubmit={submit}>
      <label className="block text-sm font-medium">Phone number
        <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} disabled={sent} autoComplete="tel" placeholder="+923001234567" className={inputClass} />
      </label>
      {sent && (
        <label className="block text-sm font-medium">Verification code
          <input inputMode="numeric" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" className={inputClass} />
        </label>
      )}
      <button type="submit" disabled={busy} className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Please wait…" : sent ? "Verify phone code" : "Send verification code"}
      </button>
      {sent && (
        <button type="button" onClick={() => { setSent(false); setCode(""); setMessage(""); setError(""); }} className="block text-sm text-accent-secondary hover:underline">Use a different number</button>
      )}
      {message && <p role="status" className="text-sm text-text-secondary">{message}</p>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </form>
  );
}
