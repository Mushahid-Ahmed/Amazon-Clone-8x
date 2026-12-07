import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL;
  return {
    rules: {
      userAgent: "*",
      disallow: ["/account", "/admin", "/api", "/auth", "/messages", "/searches", "/seller", "/sell"],
    },
    ...(base ? { sitemap: `${new URL(base).origin}/sitemap.xml` } : {}),
  };
}
