import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Calculator, MapPin, Scale } from "@/components/seo/SeoIcons";

import { comparisons, cities } from "@/lib/content/comparisons";
import { pageMetadata, safeJsonLd } from "@/lib/seo";
import { ContentHeader } from "@/components/seo/ContentHeader";
import { ContentFooter } from "@/components/seo/ContentFooter";

export const metadata: Metadata = pageMetadata({
  title: "City Salary & Cost of Living Comparisons | What's My Offer",
  description: "Compare job offers across major US tech cities. Analyze cost of living adjustments, progressive state taxes, and rent penalties side-by-side.",
  path: "/compare",
});

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "City Salary & Cost of Living Comparisons | What's My Offer",
  description: "Compare job offers across major US tech cities. Analyze cost of living adjustments, progressive state taxes, and rent penalties side-by-side.",
  url: "https://whatsmyoffer.app/compare",
};

export default function CompareHub() {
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
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-teal/25 bg-brand-teal/10 px-3 py-1 text-xs font-semibold text-brand-teal mb-4">
                <Scale className="size-3.5" />
                Comparison Engine
              </span>
              <h1 className="font-display text-3xl md:text-4xl tracking-tight text-brand-text mb-4">
                Compare City Compensation
              </h1>
              <p className="text-sm md:text-base text-brand-muted leading-relaxed">
                Relocating or deciding between remote and hybrid office offers? Compare the true purchasing power value of different cities after progressive state taxes, city taxes, and cost of living.
              </p>
            </div>
          </div>

          {/* Grid Layout: Left is comparison routes, Right is city details */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Comparisons List - Left side (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              <h2 className="font-display text-xl text-brand-text mb-4 flex items-center gap-2">
                <Calculator className="size-5 text-brand-gold" />
                Active City Matchups
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                {comparisons.map((comp) => {
                  const cityAData = cities[comp.cityA];
                  const cityBData = cities[comp.cityB];

                  return (
                    <div
                      key={comp.slug}
                      className="group relative border border-white/8 bg-[#0a0c10]/40 rounded-xl p-5 hover:border-brand-gold/30 hover:bg-[#0a0c10]/70 transition-all duration-300 soft-glow"
                    >
                      <span className="absolute inset-0 rounded-xl cursor-pointer" />
                      <div className="flex items-center justify-between text-[10px] text-white/40 mb-3">
                        <span>Comparison Matchup</span>
                        <span>{comp.lastUpdated}</span>
                      </div>

                      <h3 className="font-display text-base text-brand-text group-hover:text-brand-gold transition-colors mb-2">
                        <Link href={`/compare/${comp.slug}`}>
                          {cityAData.name} vs. {cityBData.name}
                        </Link>
                      </h3>

                      <p className="text-xs text-brand-muted line-clamp-3 leading-relaxed mb-4">
                        {comp.tldr}
                      </p>

                      <div className="flex items-center gap-1 text-[10px] font-semibold text-brand-gold">
                        View comparison math
                        <ArrowRight className="size-3 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* City Guides Summary - Right side (4 cols) */}
            <div className="lg:col-span-4 border border-white/8 bg-[#0a0c10]/20 rounded-xl p-5">
              <h2 className="font-display text-base text-brand-text mb-4 flex items-center gap-2">
                <MapPin className="size-4 text-brand-teal" />
                City Profiles & Indexes
              </h2>

              <div className="space-y-4">
                {Object.entries(cities).map(([key, city]) => (
                  <div key={key} className="border-b border-white/5 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-brand-text">
                        {city.name}, {city.state}
                      </h3>
                      <span className="text-[10px] bg-white/5 border border-white/8 rounded-full px-2 py-0.5 text-brand-muted">
                        Index: {city.colIndex}
                      </span>
                    </div>
                    <p className="text-[10px] text-brand-muted line-clamp-2 mt-1 leading-snug">
                      {city.taxRateText}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Product CTA */}
          <div className="mt-16 border-t border-white/8 pt-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-display text-xl text-brand-text mb-1">
                Comparing specific custom locations?
              </h3>
              <p className="text-xs text-brand-muted">
                Calculate custom Adjusted Value with zip-code level tax and cost-of-living data.
              </p>
            </div>
            <Link
              href="/login?next=/workspace"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gold px-6 py-2.5 text-xs font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft hover:shadow-lg hover:shadow-brand-gold/10"
            >
              Start Custom Comparison
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </main>

        <ContentFooter />
      </div>
    </>
  );
}
