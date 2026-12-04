"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "../../lib/supabase/browser";

type Mode = "phone" | "email";

const inputClass = "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 text-text-primary outline-none focus:border-accent-secondary";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("phone");
  const [phone, setPhone] = useState("+92");
  const [name, setName] = useState("");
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
      const supabase = createSupabaseBrowserClient();
      if (!supabase) throw new Error("Authentication is not configured. Contact the marketplace operator.");

      if (mode === "phone" && !sent) {
        if (!/^\+[1-9]\d{7,14}$/.test(phone.trim())) {
          throw new Error("Enter a phone number in international format, for example +923001234567.");
        }
        const { error: sendError } = await supabase.auth.signInWithOtp({
          phone: phone.trim(),
          options: { shouldCreateUser: true, data: { display_name: name.trim() } },
        });
        if (sendError) throw sendError;
        setSent(true);
        setMessage("A one-time code was sent. Enter it to verify your phone.");
      } else if (mode === "phone") {
        const { data, error: verifyError } = await supabase.auth.verifyOtp({
          phone: phone.trim(),
          token: code.trim(),
          type: "sms",
        });
        if (verifyError) throw verifyError;
        if (data.user) {
          const { error: profileError } = await supabase
            .from("profiles")
            .update({ display_name: name.trim() })
            .eq("id", data.user.id);
          if (profileError) throw profileError;
        }
        router.replace("/sell");
      } else {
        const { error: emailError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/sell` },
        });
        if (emailError) throw emailError;
        setMessage("Check your email for a sign-in link. Email sign-in does not verify a phone or enable publishing.");
      }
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
        <p className="mt-2 text-sm text-text-secondary">Phone verification is required before you can publish a listing.</p>
        <div className="mt-6 grid grid-cols-2 rounded-xl bg-surface p-1" role="tablist" aria-label="Sign-in method">
          <button type="button" role="tab" aria-selected={mode === "phone"} onClick={() => { setMode("phone"); setSent(false); setError(""); setMessage(""); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === "phone" ? "bg-background text-text-primary shadow-sm" : "text-text-secondary"}`}>Phone OTP</button>
          <button type="button" role="tab" aria-selected={mode === "email"} onClick={() => { setMode("email"); setSent(false); setError(""); setMessage(""); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === "email" ? "bg-background text-text-primary shadow-sm" : "text-text-secondary"}`}>Email link</button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "phone" ? (
            <>
              {!sent && <label className="block text-sm font-medium">Your name<input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={80} autoComplete="name" className={inputClass} /></label>}
              <label className="block text-sm font-medium">Phone number<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required disabled={sent} autoComplete="tel" placeholder="+923001234567" className={inputClass} /></label>
              {sent && <label className="block text-sm font-medium">One-time code<input inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} required minLength={4} maxLength={10} className={inputClass} /></label>}
            </>
          ) : (
            <>
              <label className="block text-sm font-medium">Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" className={inputClass} /></label>
              <p className="text-sm text-text-secondary">Email links provide account access only. Phone OTP is required to publish listings.</p>
            </>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>}
          {message && <p role="status" className="rounded-xl bg-surface px-4 py-3 text-sm text-text-secondary">{message}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-full bg-accent px-5 py-3 font-semibold text-white disabled:opacity-60">
            {busy ? "Please wait…" : mode === "email" ? "Email me a sign-in link" : sent ? "Verify phone" : "Send verification code"}
          </button>
          {sent && <button type="button" onClick={() => { setSent(false); setCode(""); setMessage(""); }} className="w-full py-2 text-sm text-accent-secondary hover:underline">Use a different phone number</button>}
        </form>
      </div>
      <p className="mt-5 text-center text-sm text-text-secondary"><Link href="/search" className="text-accent-secondary hover:underline">Continue browsing</Link></p>
    </section>
  );
}
