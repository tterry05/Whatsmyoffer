import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock } from "@/components/seo/SeoIcons";

import { guides } from "@/lib/content/guides";
import { pageMetadata, safeJsonLd } from "@/lib/seo";
import { ContentHeader } from "@/components/seo/ContentHeader";
import { ContentFooter } from "@/components/seo/ContentFooter";

export const metadata: Metadata = pageMetadata({
  title: "Career Guides & Job Offer Advice | What's My Offer",
  description: "Read decision-grade guides on comparing job offers, salary negotiation, cost of living salary adjustments, and equity valuation.",
  path: "/guides",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Career Guides & Job Offer Advice | What's My Offer",
  description: "Read decision-grade guides on comparing job offers, salary negotiation, cost of living salary adjustments, and equity valuation.",
  url: "https://whatsmyoffer.app/guides", // siteUrl or fallbacks
};

export default function GuidesHub() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="min-h-screen flex flex-col bg-brand-ink">
        <ContentHeader />

        <main className="flex-grow mx-auto w-full max-w-7xl px-6 py-12 lg:px-8">
          {/* Hero Header */}
          <div className="relative border border-white/8 bg-white/2 rounded-2xl p-8 md:p-12 overflow-hidden mb-12">
            <div className="absolute inset-0 grid-noise pointer-events-none" />
            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/25 bg-brand-gold/10 px-3 py-1 text-xs font-semibold text-brand-gold mb-4">
                <BookOpen className="size-3.5" />
                Knowledge Center
              </span>
              <h1 className="font-display text-3xl md:text-4xl tracking-tight text-brand-text mb-4">
                Decision-Grade Offer Guides
              </h1>
              <p className="text-sm md:text-base text-brand-muted leading-relaxed">
                Don&apos;t make career decisions based on headline numbers. Compare your compensation offers using real math, progressive tax drag, benefits valuations, and cost-of-living index offsets.
              </p>
            </div>
          </div>

          {/* Guides Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {guides.map((guide) => (
              <article
                key={guide.slug}
                className="group relative flex flex-col justify-between border border-white/8 bg-[#0a0c10]/50 backdrop-blur-sm rounded-xl p-6 transition-all duration-300 hover:border-brand-gold/30 hover:bg-[#0a0c10]/80 hover:translate-y-[-2px] soft-glow"
              >
                <div>
                  <div className="flex items-center gap-4 text-[11px] text-white/30 mb-3">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3" />
                      {guide.lastUpdated}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3" />
                      5 min read
                    </span>
                  </div>

                  <h2 className="font-display text-lg tracking-tight text-brand-text mb-2 group-hover:text-brand-gold transition-colors">
                    <Link href={`/guides/${guide.slug}`}>
                      <span className="absolute inset-0" />
                      {guide.title}
                    </Link>
                  </h2>

                  <p className="text-xs text-brand-muted leading-relaxed mb-4 line-clamp-3">
                    {guide.tldr}
                  </p>
                </div>

                <div className="flex items-center gap-1 text-[11px] font-semibold text-brand-gold mt-4">
                  Read guide
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </article>
            ))}
          </div>

          {/* Home CTA */}
          <div className="mt-16 border-t border-white/8 pt-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-xl text-brand-text mb-1">
                Ready to compare your live offers?
              </h3>
              <p className="text-xs text-brand-muted">
                Run a complete Adjusted Value calculation using our interactive workspace.
              </p>
            </div>
            <Link
              href="/login?next=/workspace"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-6 py-2.5 text-xs font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft hover:shadow-lg hover:shadow-brand-gold/10"
            >
              Get Started Now
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </main>

        <ContentFooter />
      </div>
    </>
  );
}
