const fallbackSiteUrl = "https://whatsmyoffer.app";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : fallbackSiteUrl);

export const siteConfig = {
  name: "What's My Offer",
  shortName: "WMO",
  tagline: "Know the true value of every job offer",
  description:
    "What's My Offer turns job offers into one adjusted value after taxes, cost of living, benefits, and negotiation signals are considered.",
  contactEmail: "security@whatsmyoffer.app",
  locale: "en_US",
} as const;
