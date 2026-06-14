import type { NextConfig } from "next";
import { buildContentSecurityPolicy } from "./lib/security/content-security-policy";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

if (process.env.NODE_ENV === "production") {
  securityHeaders.push({
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  });
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://whatsmyoffer.app";
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  process.env.SUPABASE_URL ??
  "https://placeholder.supabase.co";

const csp = buildContentSecurityPolicy({
  siteUrl,
  supabaseUrl,
  isDev: process.env.NODE_ENV === "development",
  hcaptchaEnabled: Boolean(process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY),
});

securityHeaders.push({
  key: "Content-Security-Policy",
  value: csp,
});

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/compare", destination: "/guides", permanent: true },
      { source: "/compare/:slug", destination: "/guides/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
