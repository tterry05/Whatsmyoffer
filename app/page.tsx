import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LandingContent } from "@/components/LandingContent";
import { faqItems } from "@/lib/data";
import { isGoLiveEnabled } from "@/lib/feature-flags/read";
import {
  getWorkspaceEntryHref,
  workspaceEntryLabel,
  workspaceEntryShortLabel,
} from "@/lib/feature-flags/workspace-entry";
import { pageMetadata, safeJsonLd } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { siteConfig, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const title = "Know the true value of every job offer";
const description =
  "What's My Offer is a desktop web app for US professionals that compares the current job against new offers using adjusted value, hidden signals, and negotiation-ready previews.";

export const metadata: Metadata = {
  ...pageMetadata({ title, description, path: "/" }),
  keywords: [
    "job offer calculator",
    "salary negotiation",
    "adjusted value",
    "cost of living",
    "equity value",
    "offer comparison",
    "desktop web app",
    "US job offers",
  ],
};

const softwareApplicationJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: siteConfig.name,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "15",
    priceCurrency: "USD",
    description: "90-day Decision Pass with 10 full report runs (50% launch discount from $30)",
  },
  featureList: [
    "Adjusted Value offer comparison",
    "Current job as baseline",
    "Negotiation email generation",
    "AI prompt export",
  ],
  description: siteConfig.description,
  url: siteUrl,
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqItems.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

const webPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: title,
  description,
  url: siteUrl,
  isPartOf: {
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteUrl,
  },
};

export default async function Home() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const goLive = await isGoLiveEnabled();

  if (user && goLive) {
    redirect("/workspace");
  }

  const entryHref = await getWorkspaceEntryHref();

  return (
    <>
      <LandingContent
        entryHref={entryHref}
        entryLabel={workspaceEntryLabel(goLive)}
        entryShortLabel={workspaceEntryShortLabel(goLive)}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(webPageJsonLd) }}
      />
    </>
  );
}
