"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const inputClass = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary outline-none focus:border-accent-secondary";

export default function AuthPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (!sent) {
        const response = await fetch("/api/auth/email/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        });
        if (!response.ok) throw new Error("Email sign-in is temporarily unavailable.");
        setSent(true);
        setMessage("If this address can sign in, an email is on its way. Open the link to finish. If your email includes a 6-digit code, you can enter it below.");
        return;
      }
      const response = await fetch("/api/auth/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), token: code.trim() }),
      });
      const result = await response.json() as { email_verified?: boolean; error?: { message?: string } };
      if (!response.ok) throw new Error(result.error?.message ?? "That code is not valid or has expired.");
      window.dispatchEvent(new Event("techdrop-auth-change"));
      router.replace("/sell");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not complete sign-in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-lg px-6 py-16">
      <div className="rounded-2xl border border-border bg-background p-8">
        <h1 className="text-2xl font-bold text-text-primary">Sign in to TechDrop</h1>
        <p className="mt-2 text-sm text-text-secondary">Sign in with your email. A confirmed email lets you publish listings and contact sellers.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={sent} autoComplete="email" className={inputClass} /></label>
          {sent && <label className="block text-sm font-medium">6-digit code<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required minLength={6} maxLength={6} pattern="[0-9]{6}" className={inputClass} /></label>}
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-surface px-4 py-3 text-sm text-text-secondary">{message}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-full bg-accent px-5 py-3 font-semibold text-white disabled:opacity-60">
            {busy ? "Please wait…" : sent ? "Verify code" : "Email me a sign-in link"}
          </button>
          {sent && <button type="button" onClick={() => { setSent(false); setCode(""); setError(""); setMessage(""); }} className="w-full py-2 text-sm text-accent-secondary hover:underline">Use a different email</button>}
        </form>
      </div>
      <p className="mt-5 text-center text-sm text-text-secondary"><Link href="/search" className="text-accent-secondary hover:underline">Continue browsing</Link></p>
    </section>
  );
}
