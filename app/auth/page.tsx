"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useStore } from "../../context/StoreContext";
import { ApiClientError } from "../../lib/api";

type Mode = "signin" | "signup";

const inputClass =
  "mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 font-normal text-text-primary outline-none transition placeholder:text-text-muted focus:border-accent";

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-6 py-24 text-center text-text-secondary">Loading…</div>}>
      <AuthForm />
    </Suspense>
  );
}

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, signUp, authUser, hydrated } = useStore();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const redirectTo = searchParams.get("redirect") ?? "/account";

  // Navigating during render is ignored by the App Router, so signed-in
  // visitors are sent to their destination from an effect instead.
  useEffect(() => {
    if (hydrated && authUser && !pending) router.replace(redirectTo);
  }, [authUser, hydrated, pending, redirectTo, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    if (mode === "signup" && confirm !== password) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    try {
      if (mode === "signin") {
        await signIn(email.trim(), password);
      } else {
        await signUp(name.trim(), email.trim(), password);
      }
      router.push(redirectTo);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.isNetworkError ? "Network unavailable. Please try again." : err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-24">
      <div className="rounded-2xl border border-border bg-background p-8 shadow-sm">
        <Link href="/" aria-label="TechDrop home" className="flex items-center justify-center gap-0.5 text-2xl tracking-tight">
          <span className="font-bold text-text-primary">Tech</span>
          <span className="font-bold text-accent-secondary">Drop</span>
          <span aria-hidden="true" className="ml-0.5">⚡</span>
        </Link>

        <h1 className="mt-6 text-center text-2xl font-bold tracking-tight text-text-primary">
          {mode === "signin" ? "Sign in to your account" : "Create your account"}
        </h1>

        <div role="tablist" aria-label="Authentication mode" className="mt-7 grid grid-cols-2 border-b border-border">
          {([["signin", "Sign In"], ["signup", "Create Account"]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => {
                setMode(id);
                setError("");
              }}
              className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${
                mode === id ? "border-accent text-text-primary" : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Your name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                autoComplete="name"
                className={inputClass}
              />
            </label>
          )}

          <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className={inputClass}
            />
          </label>

          <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className={inputClass}
            />
          </label>

          {mode === "signup" && (
            <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Confirm password
              <input
                type="password"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  setError("");
                }}
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClass}
              />
            </label>
          )}

          {mode === "signup" && (
            <p className="text-xs text-text-secondary">Passwords need at least 8 characters. We store only a bcrypt hash.</p>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-danger/30 bg-red-50 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-accent py-3 font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60"
          >
            {pending ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-xs text-text-secondary">
        By continuing you agree to our Terms of Use and Privacy Notice.
      </p>
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="font-medium text-accent-secondary transition hover:text-accent-hover hover:underline">
          ← Back to shopping
        </Link>
      </p>
    </div>
  );
}
