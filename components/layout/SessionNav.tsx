"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function SessionNav() {
  const [signedIn, setSignedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function refreshSession() {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not check the current session.");
        const result = await response.json() as { signed_in: boolean; is_admin: boolean };
        if (!active) return;
        setSignedIn(result.signed_in);
        setIsAdmin(result.is_admin);
        setError("");
      } catch {
        if (!active) return;
        setError("Could not check the current session.");
      }
    }
    const handleAuthChange = () => { void refreshSession(); };
    void refreshSession();
    window.addEventListener("techdrop-auth-change", handleAuthChange);
    return () => {
      active = false;
      window.removeEventListener("techdrop-auth-change", handleAuthChange);
    };
  }, []);

  async function signOut() {
    const response = await fetch("/api/auth/signout", { method: "POST" });
    if (!response.ok) {
      setError("Sign-out is unavailable.");
      return;
    }
    setSignedIn(false);
    setIsAdmin(false);
    setError("");
    window.dispatchEvent(new Event("techdrop-auth-change"));
  }

  return (
    <div className="flex items-center gap-4 text-sm">
      {signedIn ? (
        <>
          {isAdmin && <Link href="/admin" className="text-text-secondary hover:text-text-primary">Admin</Link>}
          <Link href="/messages" className="text-text-secondary hover:text-text-primary">Messages</Link>
          <Link href="/searches" className="text-text-secondary hover:text-text-primary">Saved searches</Link>
          <Link href="/seller/listings" className="text-text-secondary hover:text-text-primary">My listings</Link>
          <Link href="/account" className="text-text-secondary hover:text-text-primary">Account</Link>
          <button type="button" onClick={signOut} className="text-text-secondary hover:text-text-primary">Sign out</button>
        </>
      ) : <Link href="/auth" className="text-text-secondary hover:text-text-primary">Sign in</Link>}
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </div>
  );
}
