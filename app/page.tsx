import type { Metadata } from "next";

import { LandingContent } from "@/components/LandingContent";
import { faqItems } from "@/lib/data";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Know the true value of every job offer",
  description:
    "What's My Offer is a desktop web app for US professionals that compares the current job against new offers using adjusted value, hidden signals, and negotiation-ready previews.",
  keywords: [
    "job offer calculator",
    "salary negotiation",
    "adjusted value",
    "cost of living",
    "equity value",
    "offer comparison",
    "desktop web app",
    "generative seo",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "What's My Offer",
    title: "Know the true value of every job offer",
    description:
      "Compare your current job and competing offers using adjusted value, negotiation signals, and AI export previews.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Know the true value of every job offer",
    description:
      "Compare your current job and competing offers using adjusted value, negotiation signals, and AI export previews.",
  },
  alternates: {
    canonical: "/",
  },
};

const softwareApplicationJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "What's My Offer",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  featureList: [
    "Adjusted Value offer comparison",
    "Current job as baseline",
    "Negotiation email generation",
    "AI prompt export",
  ],
  description:
    "A job offer comparison tool that turns salary, benefits, taxes, and location into one adjusted value.",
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

function safeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default function Home() {
  return (
    <>
      <LandingContent />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
    </>
  );
}
