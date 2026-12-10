import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseOrigin = supabaseUrl ? new URL(supabaseUrl) : null;

if (supabaseOrigin && !["http:", "https:"].includes(supabaseOrigin.protocol)) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL must use HTTP or HTTPS.");
}

const isLocalSupabaseTest = process.env.TEST_TARGET === "local"
  && supabaseOrigin?.protocol === "http:"
  && ["127.0.0.1", "localhost"].includes(supabaseOrigin.hostname)
  && supabaseOrigin.port === "54321";

const config: NextConfig = {
  experimental: {
    staleTimes: {
      dynamic: 30,
    },
    dynamicOnHover: true,
  },
  images: {
    dangerouslyAllowLocalIP: isLocalSupabaseTest,
    remotePatterns: supabaseOrigin
      ? [{
          protocol: supabaseOrigin.protocol === "https:" ? "https" : "http",
          hostname: supabaseOrigin.hostname,
          pathname: "/storage/v1/object/public/listing-images/**",
        }]
      : [],
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-DNS-Prefetch-Control", value: "on" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(), microphone=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Resource-Policy", value: "same-site" },
      ],
    }];
  },
};

export default config;
