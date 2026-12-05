import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { isLocalTestTarget } from "../../../lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !process.env.NEXT_PUBLIC_SITE_URL) {
    return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
  }
  let siteUrl: URL;
  try {
    siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL);
  } catch {
    return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
  }
  if (process.env.NODE_ENV === "production" && siteUrl.protocol !== "https:" && !isLocalTestTarget()) {
    return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
  }
  const siteOrigin = siteUrl.origin;
  const isLocalLoopbackRequest = isLocalTestTarget()
    && ["127.0.0.1", "localhost"].includes(request.nextUrl.hostname)
    && request.nextUrl.port === siteUrl.port;
  if (request.nextUrl.origin !== siteOrigin && !isLocalLoopbackRequest) {
    return NextResponse.redirect(new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, siteOrigin));
  }

  const code = request.nextUrl.searchParams.get("code");
  const requestedNext = request.nextUrl.searchParams.get("next") ?? "/sell";
  const candidateNext = new URL(requestedNext, siteOrigin);
  const next = requestedNext.startsWith("/") && candidateNext.origin === siteOrigin
    ? `${candidateNext.pathname}${candidateNext.search}${candidateNext.hash}`
    : "/sell";
  const response = NextResponse.redirect(new URL(code ? next : "/auth?error=link", siteOrigin));
  const supabase = createServerClient(url, key, {
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" && !isLocalTestTarget(),
      sameSite: "lax",
      path: "/",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/auth?error=link", siteOrigin));
  }
  return response;
}
