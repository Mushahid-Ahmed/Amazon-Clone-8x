import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

function getSupabaseOrigin(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!configuredUrl) return "";

  const url = new URL(configuredUrl);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must use HTTP or HTTPS.");
  }
  return url.origin;
}

const SIGNED_IN_ONLY_PREFIXES = ["/messages", "/searches"];

function needsSession(pathname: string): boolean {
  return SIGNED_IN_ONLY_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function hasSupabaseSessionCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
}

export function proxy(request: NextRequest) {
  if (needsSession(request.nextUrl.pathname) && !hasSupabaseSessionCookie(request)) {
    const authUrl = request.nextUrl.clone();
    authUrl.pathname = "/auth";
    authUrl.search = "";
    return NextResponse.redirect(authUrl);
  }
  const nonce = randomBytes(18).toString("base64");
  const isDevelopment = process.env.NODE_ENV === "development";
  const isProduction = process.env.NODE_ENV === "production";
  const isLocalProductionTest = isProduction && process.env.TEST_TARGET === "local";
  const supabaseOrigin = getSupabaseOrigin();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const productionUrl = isProduction && siteUrl ? new URL(siteUrl) : undefined;
  const isLoopbackSite = productionUrl?.hostname === "127.0.0.1" || productionUrl?.hostname === "localhost";
  const isLocalTestOrigin = isLocalProductionTest && isLoopbackSite;
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'${isDevelopment ? " 'unsafe-inline'" : ""}`,
    "style-src-attr 'unsafe-inline'",
    `img-src 'self' data: blob:${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
    "font-src 'self' data:",
    `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ""}${isDevelopment ? " ws: wss:" : ""}`,
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isProduction && !isLocalTestOrigin ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");

  if (productionUrl) {
    const allowsLoopbackHttp = isLocalProductionTest
      && isLoopbackSite
      && productionUrl.protocol === "http:";
    if (productionUrl.protocol !== "https:" && !allowsLoopbackHttp) {
      throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS in production.");
    }
    if (request.nextUrl.host.toLowerCase() === productionUrl.host.toLowerCase() && request.nextUrl.protocol === "https:") {
      response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
