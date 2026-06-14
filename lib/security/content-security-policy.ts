// lib/security/content-security-policy.ts
const HCAPTCHA_SCRIPT = "https://js.hcaptcha.com";
const HCAPTCHA_FRAME = "https://newassets.hcaptcha.com";
const HCAPTCHA_CONNECT = "https://hcaptcha.com";

export function buildContentSecurityPolicy(input: {
  siteUrl: string;
  supabaseUrl: string;
  isDev?: boolean;
  hcaptchaEnabled?: boolean;
}): string {
  const supabaseHost = new URL(input.supabaseUrl).host;
  const vercelAnalytics = [
    "https://vitals.vercel-insights.com",
    "https://va.vercel-scripts.com",
  ];

  const connectSrc = [
    "'self'",
    `https://${supabaseHost}`,
    `wss://${supabaseHost}`,
    ...vercelAnalytics,
  ];

  if (input.isDev) {
    connectSrc.push("http://localhost:*", "ws://localhost:*");
  }

  const scriptSrc = ["'self'", "'unsafe-inline'", ...vercelAnalytics];
  const frameSrc: string[] = [];
  if (input.hcaptchaEnabled) {
    scriptSrc.push(HCAPTCHA_SCRIPT);
    frameSrc.push(HCAPTCHA_FRAME);
    connectSrc.push(HCAPTCHA_CONNECT);
  }

  const directives = [
    "default-src 'self'",
    // JSON-LD inline scripts in app/layout.tsx + Next.js hydration
    `script-src ${scriptSrc.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src ${connectSrc.join(" ")}`,
    ...(frameSrc.length > 0 ? [`frame-src 'self' ${frameSrc.join(" ")}`] : []),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://checkout.stripe.com",
    "object-src 'none'",
  ];

  return directives.join("; ");
}
